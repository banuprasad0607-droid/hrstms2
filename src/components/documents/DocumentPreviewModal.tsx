import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Download, ExternalLink, FileText, Image, File } from 'lucide-react';

interface DocumentPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentUrl: string | null;
  fileName: string;
  fileType?: string;
  onDownload?: () => void;
}

export function DocumentPreviewModal({
  open,
  onOpenChange,
  documentUrl,
  fileName,
  fileType,
  onDownload,
}: DocumentPreviewModalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (open) {
      setLoading(true);
      setError(false);
    }
  }, [open, documentUrl]);

  const getFileExtension = (name: string) => {
    return name.split('.').pop()?.toLowerCase() || '';
  };

  const extension = getFileExtension(fileName);
  const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(extension);
  const isPdf = extension === 'pdf';
  const isPreviewable = isImage || isPdf;

  const getFileIcon = () => {
    if (isImage) return <Image className="h-12 w-12 text-muted-foreground" />;
    if (isPdf) return <FileText className="h-12 w-12 text-muted-foreground" />;
    return <File className="h-12 w-12 text-muted-foreground" />;
  };

  const handleOpenExternal = () => {
    if (documentUrl) {
      window.open(documentUrl, '_blank');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[90vw] max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <DialogTitle className="truncate">{fileName}</DialogTitle>
              <Badge variant="outline" className="text-xs uppercase flex-shrink-0">
                {extension}
              </Badge>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={handleOpenExternal}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open
              </Button>
              {onDownload && (
                <Button
                  size="sm"
                  variant="default"
                  className="gap-1.5"
                  onClick={onDownload}
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 mt-4 rounded-lg border bg-muted/30 overflow-hidden">
          {!documentUrl ? (
            <div className="flex items-center justify-center h-full min-h-[400px]">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : isPreviewable ? (
            <div className="relative w-full h-full min-h-[400px]">
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              )}
              {error ? (
                <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4">
                  {getFileIcon()}
                  <p className="text-sm text-muted-foreground">Unable to preview this file</p>
                  <Button variant="outline" onClick={handleOpenExternal}>
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Open in new tab
                  </Button>
                </div>
              ) : isImage ? (
                <div className="flex items-center justify-center h-full min-h-[400px] p-4">
                  <img
                    src={documentUrl}
                    alt={fileName}
                    className="max-w-full max-h-[60vh] object-contain rounded"
                    onLoad={() => setLoading(false)}
                    onError={() => {
                      setLoading(false);
                      setError(true);
                    }}
                  />
                </div>
              ) : isPdf ? (
                <iframe
                  src={documentUrl}
                  className="w-full h-full min-h-[500px]"
                  title={fileName}
                  onLoad={() => setLoading(false)}
                  onError={() => {
                    setLoading(false);
                    setError(true);
                  }}
                />
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4">
              {getFileIcon()}
              <div className="text-center">
                <p className="text-sm font-medium">{fileName}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Preview not available for this file type
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleOpenExternal}>
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open in new tab
                </Button>
                {onDownload && (
                  <Button onClick={onDownload}>
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
