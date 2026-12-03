export async function downloadAuthenticatedAsset(
  url: string,
  filename: string,
  expectedMimePrefix?: string
): Promise<void> {
  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${sep}download=1`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Download failed (${res.status})`);
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/html')) {
    throw new Error('Authentication check intercepted download. Please reload preview and try again.');
  }

  const rawBlob = await res.blob();
  if (rawBlob.size < 1024 && expectedMimePrefix === 'video/') {
    throw new Error('Video file appears incomplete.');
  }

  const finalType =
    expectedMimePrefix === 'video/'
      ? 'video/mp4'
      : rawBlob.type || (filename.endsWith('.png') ? 'image/png' : filename.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream');

  const typedBlob = rawBlob.type === finalType ? rawBlob : new Blob([rawBlob], { type: finalType });
  const blobUrl = URL.createObjectURL(typedBlob);

  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 60000);
}
