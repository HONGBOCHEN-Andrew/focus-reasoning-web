(() => {
  const shell = document.querySelector('#paper-video');
  if (!shell) return;

  const source = (shell.dataset.youtubeUrl || '').trim();
  const match = source.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  if (!match) return;

  const local = shell.querySelector('.paper-video-local');
  const embed = shell.querySelector('.paper-video-youtube');
  const frame = embed?.querySelector('iframe');
  const status = shell.querySelector('#paper-video-status');
  if (!local || !embed || !frame) return;

  frame.src = `https://www.youtube-nocookie.com/embed/${match[1]}?rel=0&modestbranding=1`;
  local.hidden = true;
  embed.hidden = false;
  if (status) {
    status.textContent = 'YouTube';
    status.dataset.zh = 'YouTube 播放';
  }
})();
