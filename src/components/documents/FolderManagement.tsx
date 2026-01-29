import { useState } from 'react';
import { DocumentFolder } from '@/hooks/useDocumentFolders';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  FolderPlus, 
  Folder, 
  FolderOpen, 
  MoreVertical, 
  Pencil, 
  Trash2, 
  FileText,
  Loader2,
  Briefcase,
  GraduationCap,
  Shield,
  Heart,
  Star,
  Archive,
  Download
} from 'lucide-react';

const FOLDER_ICONS = [
  { value: 'folder', icon: Folder, label: 'Folder' },
  { value: 'briefcase', icon: Briefcase, label: 'Briefcase' },
  { value: 'graduation-cap', icon: GraduationCap, label: 'Education' },
  { value: 'shield', icon: Shield, label: 'Safety' },
  { value: 'heart', icon: Heart, label: 'Health' },
  { value: 'star', icon: Star, label: 'Important' },
  { value: 'archive', icon: Archive, label: 'Archive' },
];

interface FolderManagementProps {
  folders: DocumentFolder[];
  selectedFolderId: string | null;
  onSelectFolder: (folderId: string | null) => void;
  onCreateFolder: (name: string, description?: string, icon?: string) => Promise<{ error: Error | null }>;
  onRenameFolder: (id: string, name: string, description?: string) => Promise<{ error: Error | null }>;
  onDeleteFolder: (id: string) => Promise<{ error: Error | null }>;
  onDownloadFolder?: (folderId: string | null, folderName: string) => void;
  isDownloading?: boolean;
  isManagement: boolean;
  loading: boolean;
}

export function FolderManagement({
  folders,
  selectedFolderId,
  onSelectFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onDownloadFolder,
  isDownloading,
  isManagement,
  loading
}: FolderManagementProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editFolder, setEditFolder] = useState<DocumentFolder | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Folders</h3>
        {isManagement && (
          <CreateFolderDialog
            open={createOpen}
            onOpenChange={setCreateOpen}
            onSubmit={onCreateFolder}
          />
        )}
      </div>

      <div className="space-y-1.5">
        {/* All Documents */}
        <FolderButton
          name="All Documents"
          icon="folder"
          isSelected={selectedFolderId === null}
          onClick={() => onSelectFolder(null)}
        />

        {loading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        ) : (
          folders.map(folder => (
            <FolderItem
              key={folder.id}
              folder={folder}
              isSelected={selectedFolderId === folder.id}
              onSelect={() => onSelectFolder(folder.id)}
              onEdit={() => setEditFolder(folder)}
              onDelete={() => setDeleteConfirmId(folder.id)}
              onDownload={onDownloadFolder ? () => onDownloadFolder(folder.id, folder.name) : undefined}
              isDownloading={isDownloading}
              isManagement={isManagement}
            />
          ))
        )}
      </div>

      {/* Download All Button for selected folder */}
      {onDownloadFolder && selectedFolderId !== null && (
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2 mt-3"
          onClick={() => {
            const folder = folders.find(f => f.id === selectedFolderId);
            onDownloadFolder(selectedFolderId, folder?.name || 'folder');
          }}
          disabled={isDownloading}
        >
          {isDownloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          Download All
        </Button>
      )}

      {/* Edit Folder Dialog */}
      {editFolder && (
        <EditFolderDialog
          folder={editFolder}
          open={!!editFolder}
          onOpenChange={(open) => !open && setEditFolder(null)}
          onSubmit={onRenameFolder}
        />
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Folder?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete the folder. Documents inside will be moved to uncategorized.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (deleteConfirmId) {
                  await onDeleteFolder(deleteConfirmId);
                  if (selectedFolderId === deleteConfirmId) {
                    onSelectFolder(null);
                  }
                  setDeleteConfirmId(null);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function FolderButton({ 
  name, 
  icon, 
  isSelected, 
  onClick, 
  count 
}: { 
  name: string; 
  icon: string; 
  isSelected: boolean; 
  onClick: () => void;
  count?: number;
}) {
  const IconComponent = FOLDER_ICONS.find(i => i.value === icon)?.icon || Folder;

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
        isSelected 
          ? 'bg-primary text-primary-foreground shadow-sm' 
          : 'hover:bg-muted text-foreground'
      }`}
    >
      {isSelected ? (
        <FolderOpen className="h-4 w-4 shrink-0" />
      ) : (
        <IconComponent className="h-4 w-4 shrink-0" />
      )}
      <span className="flex-1 truncate text-sm font-medium">{name}</span>
      {count !== undefined && (
        <Badge variant={isSelected ? "secondary" : "outline"} className="text-xs">
          {count}
        </Badge>
      )}
    </button>
  );
}

function FolderItem({
  folder,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
  onDownload,
  isDownloading,
  isManagement
}: {
  folder: DocumentFolder;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onDownload?: () => void;
  isDownloading?: boolean;
  isManagement: boolean;
}) {
  return (
    <div className="group relative">
      <FolderButton
        name={folder.name}
        icon={folder.icon || 'folder'}
        isSelected={isSelected}
        onClick={onSelect}
        count={folder.document_count}
      />
      
      {(isManagement || onDownload) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity ${
                isSelected ? 'text-primary-foreground hover:bg-primary-foreground/20' : ''
              }`}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            {onDownload && (
              <>
                <DropdownMenuItem onClick={onDownload} disabled={isDownloading || (folder.document_count ?? 0) === 0}>
                  {isDownloading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  Download All
                </DropdownMenuItem>
                {isManagement && <DropdownMenuSeparator />}
              </>
            )}
            {isManagement && (
              <>
                <DropdownMenuItem onClick={onEdit}>
                  <Pencil className="h-4 w-4 mr-2" /> Rename
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
                  <Trash2 className="h-4 w-4 mr-2" /> Delete
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

function CreateFolderDialog({
  open,
  onOpenChange,
  onSubmit
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string, description?: string, icon?: string) => Promise<{ error: Error | null }>;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('folder');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setLoading(true);
    const { error } = await onSubmit(name.trim(), description.trim(), icon);
    setLoading(false);
    if (!error) {
      setName('');
      setDescription('');
      setIcon('folder');
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-7 w-7">
          <FolderPlus className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Folder</DialogTitle>
          <DialogDescription>Create a folder to organize employee documents</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Folder Name</Label>
            <Input 
              value={name} 
              onChange={e => setName(e.target.value)} 
              placeholder="e.g., Safety Training Documents"
            />
          </div>
          <div className="space-y-2">
            <Label>Description (Optional)</Label>
            <Textarea 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              placeholder="Brief description of folder contents"
              rows={2}
            />
          </div>
          <div className="space-y-2">
            <Label>Icon</Label>
            <div className="flex flex-wrap gap-2">
              {FOLDER_ICONS.map(({ value, icon: IconComp, label }) => (
                <Button
                  key={value}
                  type="button"
                  variant={icon === value ? "default" : "outline"}
                  size="icon"
                  className="h-10 w-10"
                  onClick={() => setIcon(value)}
                  title={label}
                >
                  <IconComp className="h-4 w-4" />
                </Button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading || !name.trim()}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Create Folder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditFolderDialog({
  folder,
  open,
  onOpenChange,
  onSubmit
}: {
  folder: DocumentFolder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (id: string, name: string, description?: string) => Promise<{ error: Error | null }>;
}) {
  const [name, setName] = useState(folder.name);
  const [description, setDescription] = useState(folder.description || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setLoading(true);
    const { error } = await onSubmit(folder.id, name.trim(), description.trim());
    setLoading(false);
    if (!error) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename Folder</DialogTitle>
          <DialogDescription>Update folder name and description</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Folder Name</Label>
            <Input 
              value={name} 
              onChange={e => setName(e.target.value)} 
              placeholder="Folder name"
            />
          </div>
          <div className="space-y-2">
            <Label>Description (Optional)</Label>
            <Textarea 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              placeholder="Brief description"
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading || !name.trim()}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
