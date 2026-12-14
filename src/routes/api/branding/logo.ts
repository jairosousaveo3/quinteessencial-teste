import { createFileRoute } from '@tanstack/react-router';
import { getPlatformSettings } from '@/lib/admin.functions';

export const Route = createFileRoute('/api/branding/logo')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const settings = await getPlatformSettings();
          const logoUrl = (settings as any)?.logo_url;

          if (!logoUrl) {
            return new Response('Not found', { status: 404 });
          }

          // Handle external HTTPS URLs
          if (logoUrl.startsWith('https://')) {
            return Response.redirect(logoUrl, 302);
          }

          // Handle internal storage URLs
          if (logoUrl.startsWith('storage://platform-branding/')) {
            const parts = logoUrl.replace('storage://', '').split('/');
            const bucket = parts[0];
            const path = parts.slice(1).join('/');

            const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
            
            const { data, error } = await supabaseAdmin.storage
              .from(bucket)
              .download(path);

            if (error || !data) {
              console.error('[API Branding Logo] Storage error:', error);
              return new Response('Error loading logo', { status: 500 });
            }

            // Determine content type from extension
            const ext = path.split('.').pop()?.toLowerCase();
            let contentType = 'image/png';
            if (ext === 'svg') contentType = 'image/svg+xml';
            else if (ext === 'webp') contentType = 'image/webp';
            else if (ext === 'jpg' || ext === 'jpeg') contentType = 'image/jpeg';

            return new Response(data, {
              headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=300',
              },
            });
          }

          return new Response('Invalid logo source', { status: 400 });
        } catch (err) {
          console.error('[API Branding Logo] Server error:', err);
          return new Response('Internal error', { status: 500 });
        }
      },
    },
  },
});
