import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  StarIcon,
  TrashIcon,
  TagIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import { notesApi } from '../../services/api';
import { cn, formatRelativeTime, truncate, debounce } from '../../utils/helpers';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { ConfirmModal } from '../../components/common/Modal';
import NoteEditor from './NoteEditor';

export default function Notes() {
  const queryClient = useQueryClient();
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // all, favorites
  const [selectedTag, setSelectedTag] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState(null);

  // Fetch notes
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['notes', searchQuery, filter, selectedTag],
    queryFn: async () => {
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (filter === 'favorites') params.favorite = 'true';
      if (selectedTag) params.tag = selectedTag;
      
      const response = await notesApi.getAll(params);
      return response.data.data;
    },
  });

  const notes = data?.notes || [];

  // Get all unique tags
  const allTags = [...new Set(notes.flatMap(note => note.tags || []))];

  // Create note mutation
  const createMutation = useMutation({
    mutationFn: async () => {
      const response = await notesApi.create({
        title: 'Untitled Note',
        content: '',
        is_favorite: false,
        tags: [],
      });
      return response.data.data;
    },
    onSuccess: (newNote) => {
      queryClient.invalidateQueries(['notes']);
      setSelectedNoteId(newNote.id);
      toast.success('Note created!');
    },
    onError: () => {
      toast.error('Failed to create note');
    },
  });

  // Delete note mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => notesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['notes']);
      if (selectedNoteId === noteToDelete) {
        setSelectedNoteId(null);
      }
      setDeleteModalOpen(false);
      setNoteToDelete(null);
      toast.success('Note deleted!');
    },
    onError: () => {
      toast.error('Failed to delete note');
    },
  });

  // Toggle favorite mutation
  const toggleFavoriteMutation = useMutation({
    mutationFn: ({ id, is_favorite }) => notesApi.update(id, { is_favorite }),
    onSuccess: () => {
      queryClient.invalidateQueries(['notes']);
    },
  });

  // Debounced search
  const debouncedSearch = useCallback(
    debounce((value) => setSearchQuery(value), 300),
    []
  );

  // Select first note if none selected and notes exist
  useEffect(() => {
    if (!selectedNoteId && notes.length > 0) {
      setSelectedNoteId(notes[0].id);
    }
  }, [notes, selectedNoteId]);

  const selectedNote = notes.find(n => n.id === selectedNoteId);

  const handleDelete = (note, e) => {
    e.stopPropagation();
    setNoteToDelete(note.id);
    setDeleteModalOpen(true);
  };

  const handleToggleFavorite = (note, e) => {
    e.stopPropagation();
    toggleFavoriteMutation.mutate({ id: note.id, is_favorite: !note.is_favorite });
  };

  const handleSelectNote = (noteId) => {
    setSelectedNoteId(noteId);
  };

  const handleBackToList = () => {
    setSelectedNoteId(null);
  };

  return (
    <div className="h-[calc(100vh-8rem)] relative z-0">
      <div className="flex h-full gap-4">
        {/* Notes List Panel - Hidden on mobile when note is selected */}
        <div className={cn(
          "w-full lg:w-[400px] flex flex-col card overflow-hidden",
          selectedNoteId && "hidden lg:flex"
        )}>
          {/* Header */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Notes
              </h1>
              <Button
                size="sm"
                leftIcon={<PlusIcon className="w-4 h-4" />}
                onClick={() => createMutation.mutate()}
                isLoading={createMutation.isPending}
              >
                New
              </Button>
            </div>

            {/* Search */}
            <Input
              placeholder="Search notes..."
              leftIcon={<MagnifyingGlassIcon className="w-4 h-4" />}
              onChange={(e) => debouncedSearch(e.target.value)}
              className="mb-3"
            />

            {/* Filters */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => { setFilter('all'); setSelectedTag(null); }}
                className={cn(
                  'px-3 py-1.5 text-sm rounded-lg transition-colors',
                  filter === 'all' && !selectedTag
                    ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                )}
              >
                All
              </button>
              <button
                onClick={() => { setFilter('favorites'); setSelectedTag(null); }}
                className={cn(
                  'px-3 py-1.5 text-sm rounded-lg transition-colors flex items-center gap-1.5',
                  filter === 'favorites'
                    ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                )}
              >
                <StarIcon className="w-4 h-4" />
                Favorites
              </button>
              
              {/* Tags */}
              {allTags.slice(0, 3).map(tag => (
                <button
                  key={tag}
                  onClick={() => { setSelectedTag(tag); setFilter('all'); }}
                  className={cn(
                    'px-3 py-1.5 text-sm rounded-lg transition-colors flex items-center gap-1.5',
                    selectedTag === tag
                      ? 'bg-slate-200 dark:bg-slate-600 text-slate-800 dark:text-slate-200'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                  )}
                >
                  <TagIcon className="w-3 h-3" />
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Notes List */}
          <div className="flex-1 overflow-y-auto p-2">
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="p-4 rounded-xl">
                    <div className="skeleton h-4 w-3/4 mb-2" />
                    <div className="skeleton h-3 w-full mb-1" />
                    <div className="skeleton h-3 w-2/3" />
                  </div>
                ))}
              </div>
            ) : notes.length === 0 ? (
              <EmptyState
                title="No notes found"
                description={searchQuery ? "Try a different search term" : "Create your first note to get started"}
                action={
                  !searchQuery && (
                    <Button
                      size="sm"
                      leftIcon={<PlusIcon className="w-4 h-4" />}
                      onClick={() => createMutation.mutate()}
                    >
                      Create Note
                    </Button>
                  )
                }
              />
            ) : (
              <AnimatePresence mode="popLayout">
                {notes.map((note, index) => (
                  <motion.div
                    key={note.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => handleSelectNote(note.id)}
                    className={cn(
                      'group p-4 rounded-xl cursor-pointer transition-all duration-200 mb-2',
                      'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                      selectedNoteId === note.id
                        ? 'bg-primary-50 dark:bg-primary-900/20 border-l-4 border-primary-500'
                        : 'border-l-4 border-transparent'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className={cn(
                        'font-medium truncate',
                        selectedNoteId === note.id
                          ? 'text-primary-900 dark:text-primary-100'
                          : 'text-slate-900 dark:text-white'
                      )}>
                        {note.title || 'Untitled'}
                      </h3>
                      
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleToggleFavorite(note, e)}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-600"
                        >
                          {note.is_favorite ? (
                            <StarSolidIcon className="w-4 h-4 text-amber-500" />
                          ) : (
                            <StarIcon className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                        <button
                          onClick={(e) => handleDelete(note, e)}
                          className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-slate-400 hover:text-red-500"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mb-2">
                      {truncate(note.content?.replace(/[#*`]/g, ''), 100) || 'No content'}
                    </p>

                    <div className="flex items-center justify-between">
                      <div className="flex flex-wrap gap-1">
                        {note.tags?.slice(0, 2).map(tag => (
                          <Badge key={tag} size="sm">{tag}</Badge>
                        ))}
                        {note.tags?.length > 2 && (
                          <Badge size="sm" variant="default">+{note.tags.length - 2}</Badge>
                        )}
                      </div>
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        {formatRelativeTime(note.updated_at)}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* Note Editor Panel - Full screen on mobile when note selected */}
        <div className={cn(
          "flex-1",
          selectedNoteId ? "flex" : "hidden lg:flex"
        )}>
          {selectedNote ? (
            <NoteEditor 
              note={selectedNote} 
              onUpdate={() => queryClient.invalidateQueries(['notes'])}
              onBack={handleBackToList}
              showBackButton={true}
            />
          ) : (
            <Card className="flex-1 flex items-center justify-center">
              <EmptyState
                title="Select a note"
                description="Choose a note from the list to view and edit"
              />
            </Card>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={() => deleteMutation.mutate(noteToDelete)}
        title="Delete Note"
        message="Are you sure you want to delete this note? This action cannot be undone."
        confirmText="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
