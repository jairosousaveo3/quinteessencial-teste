import { createFileRoute } from '@tanstack/react-router';
import { getPlatformSettings } from '@/lib/admin.functions';

export const Route = createFileRoute('/api/branding/favicon')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const settings = await getPlatformSettings();
          const faviconUrl = (settings as any)?.favicon_url;

          if (!faviconUrl) {
            return new Response('Not found', { status: 404 });
          }

          // Handle external HTTPS URLs
          if (faviconUrl.startsWith('https://')) {
            return Response.redirect(faviconUrl, 302);
          }

          // Handle internal storage URLs
          if (faviconUrl.startsWith('storage://platform-branding/')) {
            const parts = faviconUrl.replace('storage://', '').split('/');
            const bucket = parts[0];
            const path = parts.slice(1).join('/');

            const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
            
            const { data, error } = await supabaseAdmin.storage
              .from(bucket)
              .download(path);

            if (error || !data) {
              console.error('[API Branding Favicon] Storage error:', error);
              return new Response('Error loading favicon', { status: 500 });
            }

            // Determine content type
            const ext = path.split('.').pop()?.toLowerCase();
            let contentType = 'image/x-icon';
            if (ext === 'png') contentType = 'image/png';
            else if (ext === 'svg') contentType = 'image/svg+xml';
            else if (ext === 'svg') contentType = 'image/svg+xml';
            else if (ext === 'ico') contentType = 'image/x-icon';

            return new Response(data, {
              headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=300',
              },
            });
          }

          return new Response('Invalid favicon source', { status: 400 });
        } catch (err) {
          console.error('[API Branding Favicon] Server error:', err);
          return new Response('Internal error', { status: 500 });
        }
      },
    },
  },
});
