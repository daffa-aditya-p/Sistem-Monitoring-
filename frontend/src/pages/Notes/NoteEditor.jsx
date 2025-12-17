import { useState, useEffect, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  StarIcon,
  TagIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
  ArrowLeftIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import { notesApi } from '../../services/api';
import { cn, debounce, formatRelativeTime } from '../../utils/helpers';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';

export default function NoteEditor({ note, onUpdate, onBack, showBackButton }) {
  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const [tags, setTags] = useState(note?.tags || []);
  const [newTag, setNewTag] = useState('');
  const [saveStatus, setSaveStatus] = useState('saved'); // saved, saving, error

  // Reset state when note changes
  useEffect(() => {
    setTitle(note?.title || '');
    setContent(note?.content || '');
    setTags(note?.tags || []);
    setSaveStatus('saved');
  }, [note?.id]);

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data) => notesApi.update(note.id, data),
    onSuccess: () => {
      setSaveStatus('saved');
      onUpdate?.();
    },
    onError: () => {
      setSaveStatus('error');
      toast.error('Failed to save');
    },
  });

  // Toggle favorite mutation
  const toggleFavoriteMutation = useMutation({
    mutationFn: (is_favorite) => notesApi.update(note.id, { is_favorite }),
    onSuccess: () => {
      onUpdate?.();
    },
  });

  // Debounced auto-save
  const debouncedSave = useCallback(
    debounce((data) => {
      updateMutation.mutate(data);
    }, 1000),
    [note?.id]
  );

  // Handle title change
  const handleTitleChange = (value) => {
    setTitle(value);
    setSaveStatus('saving');
    debouncedSave({ title: value, content, tags });
  };

  // Handle content change
  const handleContentChange = (value) => {
    setContent(value);
    setSaveStatus('saving');
    debouncedSave({ title, content: value, tags });
  };

  // Handle add tag
  const handleAddTag = (e) => {
    e.preventDefault();
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      const newTags = [...tags, newTag.trim()];
      setTags(newTags);
      setNewTag('');
      setSaveStatus('saving');
      debouncedSave({ title, content, tags: newTags });
    }
  };

  // Handle remove tag
  const handleRemoveTag = (tagToRemove) => {
    const newTags = tags.filter(t => t !== tagToRemove);
    setTags(newTags);
    setSaveStatus('saving');
    debouncedSave({ title, content, tags: newTags });
  };

  // Handle toggle favorite
  const handleToggleFavorite = () => {
    toggleFavoriteMutation.mutate(!note.is_favorite);
  };

  if (!note) return null;

  return (
    <Card className="flex-1 flex flex-col overflow-hidden" padding="none">
      {/* Header */}
      <div className="flex items-center justify-between px-4 lg:px-6 py-4 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-3">
          {/* Back Button (Mobile) */}
          {showBackButton && (
            <button
              onClick={onBack}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-500 hover:text-slate-700 
                         hover:bg-slate-100 dark:hover:bg-slate-700 dark:text-slate-400"
            >
              <ArrowLeftIcon className="w-5 h-5" />
            </button>
          )}
          
          {/* Save Status */}
          <div className="flex items-center gap-2 text-sm">
            {saveStatus === 'saving' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400"
              >
                <ArrowPathIcon className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </motion.div>
            )}
            {saveStatus === 'saved' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"
              >
                <CheckCircleIcon className="w-4 h-4" />
                <span>Saved</span>
              </motion.div>
            )}
            {saveStatus === 'error' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-1.5 text-red-500"
              >
                <XCircleIcon className="w-4 h-4" />
                <span>Error saving</span>
              </motion.div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Last updated - hide on small screens */}
          <span className="hidden sm:inline text-sm text-slate-500 dark:text-slate-400">
            Updated {formatRelativeTime(note.updated_at)}
          </span>

          {/* Favorite Toggle */}
          <button
            onClick={handleToggleFavorite}
            className={cn(
              'p-2 rounded-lg transition-colors',
              note.is_favorite
                ? 'text-amber-500 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
            )}
          >
            {note.is_favorite ? (
              <StarSolidIcon className="w-5 h-5" />
            ) : (
              <StarIcon className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6">
        {/* Title */}
        <input
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Note title..."
          className="w-full text-2xl font-bold bg-transparent text-slate-900 dark:text-white 
                     placeholder:text-slate-400 dark:placeholder:text-slate-500
                     border-none outline-none mb-4"
        />

        {/* Tags */}
        <div className="flex flex-wrap items-center gap-2 mb-6 pb-4 border-b border-slate-200 dark:border-slate-700">
          <TagIcon className="w-4 h-4 text-slate-400" />
          
          {tags.map(tag => (
            <Badge 
              key={tag}
              variant="primary"
              className="cursor-pointer hover:opacity-80"
              onClick={() => handleRemoveTag(tag)}
            >
              {tag}
              <span className="ml-1 opacity-60">×</span>
            </Badge>
          ))}
          
          <form onSubmit={handleAddTag} className="inline-flex">
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="Add tag..."
              className="w-24 text-sm bg-transparent text-slate-600 dark:text-slate-400 
                         placeholder:text-slate-400 dark:placeholder:text-slate-500
                         border-none outline-none"
            />
          </form>
        </div>

        {/* Content */}
        <textarea
          value={content}
          onChange={(e) => handleContentChange(e.target.value)}
          placeholder="Start writing... (supports Markdown)"
          className="w-full h-[calc(100%-150px)] min-h-[300px] bg-transparent 
                     text-slate-700 dark:text-slate-300 
                     placeholder:text-slate-400 dark:placeholder:text-slate-500
                     border-none outline-none resize-none
                     font-mono text-sm leading-relaxed"
        />
      </div>

      {/* Footer - Formatting Hints */}
      <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-700 
                      bg-slate-50 dark:bg-slate-800/50">
        <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span><code className="px-1 py-0.5 bg-slate-200 dark:bg-slate-700 rounded">**bold**</code></span>
          <span><code className="px-1 py-0.5 bg-slate-200 dark:bg-slate-700 rounded">*italic*</code></span>
          <span><code className="px-1 py-0.5 bg-slate-200 dark:bg-slate-700 rounded"># Heading</code></span>
          <span><code className="px-1 py-0.5 bg-slate-200 dark:bg-slate-700 rounded">- List item</code></span>
          <span><code className="px-1 py-0.5 bg-slate-200 dark:bg-slate-700 rounded">`code`</code></span>
        </div>
      </div>
    </Card>
  );
}
