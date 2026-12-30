(() => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#site-nav');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    toggle.innerHTML = open ? '닫기 <span aria-hidden="true">−</span>' : '메뉴 <span aria-hidden="true">+</span>';
    nav.dataset.open = String(open);
  };
  toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      toggle.focus();
    }
  });

  const demo = document.querySelector('[data-demo]');
  if (!demo) return;
  const runs = [
    {context: '처음에는 파일 두 개를 내려받습니다.', output: 'added=2 updated=0 unchanged=0\nrepaired=0 failed=0 planned=0\n\nadded: demo-course/lesson-01.txt\nadded: demo-course/lesson-02.txt'},
    {context: '두 파일을 다시 확인했습니다. 바뀐 파일은 없습니다.', output: 'added=0 updated=0 unchanged=2\nrepaired=0 failed=0 planned=0\n\nunchanged: demo-course/lesson-01.txt\nunchanged: demo-course/lesson-02.txt'},
    {context: '두 번째 파일만 바뀌었습니다.', output: 'added=0 updated=1 unchanged=1\nrepaired=0 failed=0 planned=0\n\nunchanged: demo-course/lesson-01.txt\nupdated: demo-course/lesson-02.txt'}
  ];
  const output = demo.querySelector('.demo-output');
  const copy = demo.querySelector('[data-copy]');
  const status = demo.querySelector('[data-copy-status]');
  demo.querySelectorAll('[data-run]').forEach(button => button.addEventListener('click', () => {
    demo.querySelectorAll('[data-run]').forEach(other => other.setAttribute('aria-pressed', String(button === other)));
    const run = runs[Number(button.dataset.run)];
    demo.querySelector('.demo-context').textContent = run.context;
    output.textContent = run.output;
    status.textContent = '';
    copy.textContent = '결과 복사';
  }));
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(output.textContent);
      copy.textContent = '복사 완료';
      status.textContent = '실행 결과를 복사했습니다.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(output);
      selection.removeAllRanges();
      selection.addRange(range);
      output.focus();
      copy.textContent = '결과 선택 완료';
      status.textContent = '자동 복사가 되지 않아 결과를 선택했습니다. 직접 복사해 주세요.';
    }
  });
})();

