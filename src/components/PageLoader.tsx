export function PageLoader() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-background">
            <div className="animate-pulse flex flex-col items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-primary/20" />
                <p className="text-muted-foreground">Loading...</p>
            </div>
        </div>
    );
}
