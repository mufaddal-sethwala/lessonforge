"""Background job service using Redis Queue (RQ)."""
import json
import uuid
from typing import Optional, Callable, Any, Dict
from redis import Redis
from rq import Queue
from rq.job import Job

from ..config import settings
from ..models.schemas import JobStatus, JobResponse


class JobService:
    """
    Service for managing background jobs using Redis Queue.
    
    Provides async job execution for long-running tasks like:
    - Book generation
    - PDF export
    - Image generation
    
    Jobs emit progress events via Redis pub/sub for real-time updates.
    """
    
    def __init__(self):
        self.redis = Redis.from_url(settings.redis_url)
        self.queue = Queue(connection=self.redis)
        self.progress_channel = "job_progress"
    
    def enqueue(
        self,
        func: Callable,
        *args,
        job_id: Optional[str] = None,
        **kwargs
    ) -> str:
        """
        Enqueue a function for background execution.
        
        Args:
            func: Function to execute
            *args: Positional arguments for the function
            job_id: Optional custom job ID
            **kwargs: Keyword arguments for the function
            
        Returns:
            Job ID string
        """
        if job_id is None:
            job_id = str(uuid.uuid4())
        
        job = self.queue.enqueue(
            func,
            *args,
            job_id=job_id,
            job_timeout='30m',
            **kwargs
        )
        
        return job.id
    
    def get_status(self, job_id: str) -> JobResponse:
        """
        Get the current status of a job.
        
        Args:
            job_id: The job ID to check
            
        Returns:
            JobResponse with current status and any results
        """
        try:
            job = Job.fetch(job_id, connection=self.redis)
        except Exception:
            return JobResponse(
                job_id=job_id,
                status=JobStatus.FAILED,
                progress=0,
                error="Job not found"
            )
        
        # Map RQ status to our status enum
        status_map = {
            'queued': JobStatus.PENDING,
            'started': JobStatus.PROCESSING,
            'finished': JobStatus.COMPLETED,
            'failed': JobStatus.FAILED,
            'deferred': JobStatus.PENDING,
            'scheduled': JobStatus.PENDING,
        }
        
        status = status_map.get(job.get_status(), JobStatus.PENDING)
        
        # Get progress from job meta
        progress = job.meta.get('progress', 0)
        if status == JobStatus.COMPLETED:
            progress = 100
        
        return JobResponse(
            job_id=job_id,
            status=status,
            progress=progress,
            result=job.result if status == JobStatus.COMPLETED else None,
            error=str(job.exc_info) if job.exc_info else None
        )
    
    def update_progress(self, job_id: str, progress: int, message: str = ""):
        """
        Update job progress and emit progress event.
        
        Args:
            job_id: The job ID
            progress: Progress percentage (0-100)
            message: Optional status message
        """
        try:
            job = Job.fetch(job_id, connection=self.redis)
            job.meta['progress'] = progress
            job.meta['message'] = message
            job.save_meta()
            
            # Publish progress event
            event = {
                'job_id': job_id,
                'progress': progress,
                'message': message
            }
            self.redis.publish(self.progress_channel, json.dumps(event))
        except Exception:
            pass  # Job might not exist yet
    
    def cancel(self, job_id: str) -> bool:
        """
        Cancel a pending or running job.
        
        Args:
            job_id: The job ID to cancel
            
        Returns:
            True if cancelled, False otherwise
        """
        try:
            job = Job.fetch(job_id, connection=self.redis)
            job.cancel()
            return True
        except Exception:
            return False
    
    def get_queue_stats(self) -> Dict[str, int]:
        """Get current queue statistics."""
        return {
            'queued': len(self.queue),
            'failed': len(self.queue.failed_job_registry),
            'finished': len(self.queue.finished_job_registry),
            'started': len(self.queue.started_job_registry),
        }


# Singleton instance
_job_service: Optional[JobService] = None


def get_job_service() -> JobService:
    """Get or create the job service singleton."""
    global _job_service
    if _job_service is None:
        _job_service = JobService()
    return _job_service
