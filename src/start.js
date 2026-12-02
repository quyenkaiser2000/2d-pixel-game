(() => {
  const status = document.querySelector('#combat-status');
  const loadError = document.querySelector('#load-error');

  function showError(title, message) {
    status.textContent = title;
    loadError.textContent = message;
    loadError.hidden = false;
  }

  if (location.protocol === 'file:') {
    showError('Cần mở game qua HTTP',
      'Trình duyệt chặn mã game khi mở trực tiếp index.html. Chạy node scripts/serve.mjs trong thư mục game rồi mở ');
    const link = document.createElement('a');
    link.href = 'http://127.0.0.1:8000/' + location.hash;
    link.textContent = 'máy chủ cục bộ';
    loadError.append(link, '.');
    return;
  }

  import('./main.js').catch(error => {
    console.error(error);
    showError('Lỗi khởi động', 'Không tải được mã game. Tải lại trang để thử lại.');
  });
})();
