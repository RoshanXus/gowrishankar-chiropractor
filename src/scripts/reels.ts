// His Instagram reels and YouTube Shorts open in a dialog. Nothing from Instagram or YouTube loads until a tap.
// Modified clicks (new tab, etc.) and no-JS visitors just follow the link.
export function initReels(onOpen: () => void, onClose: () => void): () => void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-reel-dialog]');
  const frame = dialog?.querySelector<HTMLElement>('[data-reel-frame]');
  const closeBtn = dialog?.querySelector<HTMLButtonElement>('[data-reel-close]');
  if (!dialog || !frame || typeof dialog.showModal !== 'function') return () => {};

  let opener: HTMLElement | null = null;

  const open = (kind: string, id: string, label: string) => {
    const src =
      kind === 'yt'
        ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&playsinline=1&rel=0`
        : `https://www.instagram.com/reel/${encodeURIComponent(id)}/embed/`;
    const iframe = document.createElement('iframe');
    iframe.src = src;
    iframe.title = label;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.loading = 'eager';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.dataset.kind = kind;
    frame.replaceChildren(iframe);
    dialog.showModal();
    onOpen();
  };

  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-reel]');
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    opener = a;
    const [kind, id] = (a.dataset.reel ?? '').split(':');
    open(kind, id, a.dataset.label ?? a.textContent?.trim() ?? '');
  };
  const close = () => dialog.close();
  const onClose_ = () => {
    frame.replaceChildren();
    onClose();
    opener?.focus({ preventScroll: true });
  };
  const onBackdrop = (e: MouseEvent) => { if (e.target === dialog) dialog.close(); };

  document.addEventListener('click', onClick);
  closeBtn?.addEventListener('click', close);
  dialog.addEventListener('close', onClose_);
  dialog.addEventListener('click', onBackdrop);
  return () => {
    document.removeEventListener('click', onClick);
    closeBtn?.removeEventListener('click', close);
    dialog.removeEventListener('close', onClose_);
    dialog.removeEventListener('click', onBackdrop);
    if (dialog.open) dialog.close();
  };
}
