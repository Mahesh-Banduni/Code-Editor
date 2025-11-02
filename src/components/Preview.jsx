import { useEffect, useRef } from 'react';

export default function Preview({ code, assets }) {
  const iframeRef = useRef(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    try {
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc) return;

      // Empty state handling
      if (!code?.trim()) {
        doc.open();
        doc.write(`
          <html><body style="margin:0;padding:20px;font-family:Arial">
            <div style="text-align:center;margin-top:50px;color:#666">
              <h3>No HTML content to preview</h3>
              <p>Select an HTML file to see the preview</p>
            </div>
          </body></html>
        `);
        doc.close();
        return;
      }

      // Prepare assets
      const styles = (assets?.styles || []).map(s => `<style>${s}</style>`).join('\n');
      
      // Wrap each script in an IIFE to prevent variable conflicts
      const processedScripts = (assets?.scripts || []).map(script => 
        `(function() {\n${script}\n})();`
      ).join('\n');
      
      const scripts = `<script>${processedScripts}</script>`;

      // Process HTML to inline all resources
      let processedHTML = code;
      
      // 1. Remove all CSS link tags
      processedHTML = processedHTML.replace(
        /<link[^>]*rel=["']stylesheet["'][^>]*href=["'][^"']*["'][^>]*>/gi,
        ''
      );
      
      // 2. Remove all JS script src tags
      processedHTML = processedHTML.replace(
        /<script[^>]*src=["'][^"']*["'][^>]*><\/script>/gi,
        ''
      );

      // 3. Ensure we have a complete HTML document
      if (!processedHTML.toLowerCase().includes('<html')) {
        processedHTML = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            ${styles}
          </head>
          <body>
            ${processedHTML}
            ${scripts}
          </body>
          </html>
        `;
      } else {
        // For complete HTML documents, inject in proper locations
        if (styles && processedHTML.toLowerCase().includes('</head>')) {
          processedHTML = processedHTML.replace(/<\/head>/i, `${styles}\n</head>`);
        }
        
        if (scripts && processedHTML.toLowerCase().includes('</body>')) {
          processedHTML = processedHTML.replace(/<\/body>/i, `${scripts}\n</body>`);
        }
      }

      // Write to iframe
      doc.open();
      doc.write(processedHTML);
      doc.close();

      // Add error listener
      iframe.onerror = (error) => {
        console.error('Iframe error:', error);
        const errorDoc = iframe.contentDocument || iframe.contentWindow?.document;
        errorDoc.open();
        errorDoc.write(`
          <html><body style="padding:20px;font-family:Arial">
            <div style="color:red">
              <h3>Script Error</h3>
              <p>${error.message}</p>
            </div>
          </body></html>
        `);
        errorDoc.close();
      };

    } catch (error) {
      console.error('Preview error:', error);
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(`
          <html><body style="padding:20px;font-family:Arial">
            <div style="color:red">
              <h3>Preview Error</h3>
              <p>${error.message}</p>
              <p>Check console for details</p>
            </div>
          </body></html>
        `);
        doc.close();
      }
    }
  }, [code, assets]);

  return (
    <div className="w-full h-full flex flex-col">
      <div className="h-8 bg-gray-800 flex items-center justify-between px-3 text-xs font-medium border-b border-gray-700">
        <span>PREVIEW</span>
        <span className="text-gray-400">Live Preview</span>
      </div>
      
      <div className="flex-1 bg-white">
        <iframe
          ref={iframeRef}
          title="Preview"
          className="w-full h-full border-none"
          sandbox="allow-scripts allow-same-origin allow-modals allow-forms allow-presentation"
          srcDoc="<!DOCTYPE html><html><head><title>Loading...</title></head><body><div>Loading preview...</div></body></html>"
        />
      </div>
    </div>
  );
}