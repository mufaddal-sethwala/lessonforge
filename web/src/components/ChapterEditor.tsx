'use client';

import { useState } from 'react';
import { Chapter, api } from '@/lib/api';
import { Save, RefreshCw, Image, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface ChapterEditorProps {
  chapter: Chapter;
  onUpdate: (chapter: Chapter) => void;
}

export default function ChapterEditor({ chapter, onUpdate }: ChapterEditorProps) {
  const [content, setContent] = useState(chapter.content);
  const [title, setTitle] = useState(chapter.title);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [imagePrompt, setImagePrompt] = useState('');
  const [generatingImage, setGeneratingImage] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await api.updateChapter(chapter._id, { title, content });
      onUpdate(updated);
    } catch (error) {
      console.error('Failed to save chapter:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async () => {
    if (!confirm('This will replace the current content. Continue?')) return;
    
    setRegenerating(true);
    try {
      const updated = await api.regenerateChapter(chapter._id);
      setContent(updated.content);
      setTitle(updated.title);
      onUpdate(updated);
    } catch (error) {
      console.error('Failed to regenerate chapter:', error);
    } finally {
      setRegenerating(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!imagePrompt.trim()) return;
    
    setGeneratingImage(true);
    try {
      const updated = await api.generateChapterImage(chapter._id, imagePrompt);
      onUpdate(updated);
      setImagePrompt('');
    } catch (error) {
      console.error('Failed to generate image:', error);
    } finally {
      setGeneratingImage(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md">
      <div className="border-b p-4">
        <div className="flex items-center justify-between">
          <div className="flex-1 mr-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Chapter {chapter.chapterNumber} Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPreviewMode(!previewMode)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50"
            >
              {previewMode ? 'Edit' : 'Preview'}
            </button>
            <button
              onClick={handleRegenerate}
              disabled={regenerating}
              className="flex items-center px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
            >
              {regenerating ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-1" />
              )}
              Regenerate
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center px-4 py-2 text-sm bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-1" />
              )}
              Save
            </button>
          </div>
        </div>
      </div>

      <div className="p-4">
        {previewMode ? (
          <div className="a4-page markdown-content">
            <h1>{title}</h1>
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        ) : (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full h-[600px] px-4 py-3 font-mono text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
            placeholder="Write your chapter content in Markdown..."
          />
        )}
      </div>

      {/* Image Generation */}
      <div className="border-t p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Generate Illustration
        </label>
        <div className="flex space-x-2">
          <input
            type="text"
            value={imagePrompt}
            onChange={(e) => setImagePrompt(e.target.value)}
            placeholder="Describe the image you want to generate..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <button
            onClick={handleGenerateImage}
            disabled={generatingImage || !imagePrompt.trim()}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            {generatingImage ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <Image className="h-4 w-4 mr-1" />
            )}
            Generate
          </button>
        </div>

        {/* Display chapter images */}
        {chapter.images && chapter.images.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-4">
            {chapter.images.map((img, index) => (
              <div key={index} className="relative group">
                <img
                  src={`data:image/png;base64,${img.imageBase64}`}
                  alt={img.description}
                  className="w-full rounded-lg"
                />
                <p className="text-xs text-gray-500 mt-1">{img.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
