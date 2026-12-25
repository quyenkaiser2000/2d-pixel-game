import {portraits} from './quest-dialogue.js';
import {openRubbing} from './puzzles/rubbing.js';

// Bảng câu đố của cốt truyện. Mỗi câu đố nhận khung này để vẽ phần của mình và gọi finish() khi giải xong.
const puzzles = {
  rubbing:{open:openRubbing, title:'Nét khắc ở góc bài', portrait:'librarian', speaker:'Thủ các Kỷ Tàng', role:'Tàng Vân Các'}
};

let dialog, stop, solved;

function element(tag, className, parent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  parent?.append(node);
  return node;
}

function build() {
  dialog = element('dialog', 'story-puzzle', document.body);
  dialog.id = 'story-puzzle';
  dialog.setAttribute('aria-labelledby', 'story-puzzle-title');
  dialog.innerHTML = `<div class="quest-dialogue-plate">
    <header class="quest-dialogue-heading">
      <img class="quest-dialogue-portrait" alt="" width="76" height="76" decoding="async">
      <div class="quest-dialogue-identity"><h2 id="story-puzzle-title"></h2><p></p></div>
      <button class="quest-dialogue-close" type="button" aria-label="Đóng">×</button>
    </header>
    <div class="story-puzzle-body">
      <p class="story-puzzle-talk" role="status"></p>
      <div class="story-puzzle-stage"></div>
    </div>
    <footer class="quest-dialogue-footer story-puzzle-footer"><small></small></footer>
  </div>`;
  dialog.querySelector('.quest-dialogue-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    stop?.();
    stop = undefined;
    dialog.querySelector('.story-puzzle-stage').replaceChildren();
    const done = solved;
    solved = undefined;
    done?.();
  });
}

export function openStoryPuzzle(kind, {openDialog, onSolved, reduced}) {
  const puzzle = puzzles[kind];
  if (!puzzle || dialog?.open) return false;
  if (!dialog) build();
  const find = selector => dialog.querySelector(selector);
  const footer = find('.story-puzzle-footer'), hint = footer.querySelector('small');
  const stage = find('.story-puzzle-stage'), talk = find('.story-puzzle-talk');
  dialog.dataset.kind = kind;
  find('h2').textContent = puzzle.title;
  find('.quest-dialogue-identity p').textContent = [puzzle.speaker, puzzle.role].filter(Boolean).join(' · ');
  const image = find('img');
  image.hidden = !portraits[puzzle.portrait];
  if (!image.hidden) image.src = portraits[puzzle.portrait];
  openDialog(dialog);
  stop = puzzle.open({
    stage,
    reduced:Boolean(reduced?.matches),
    say(text) {
      talk.textContent = text;
      find('.story-puzzle-body').scrollTop = 0;
    },
    // Nút ở chân bảng. note: hướng dẫn thao tác ngắn nằm cạnh nút.
    actions(list, note = '') {
      hint.textContent = note;
      footer.replaceChildren(hint, ...list.map(({label, run, primary}) => {
        const button = element('button', primary ? 'quest-dialogue-confirm' : 'quest-dialogue-confirm is-quiet');
        button.type = 'button';
        button.textContent = label;
        button.addEventListener('click', run);
        return button;
      }));
      footer.hidden = !list.length && !note;
      if (list.some(action => action.primary)) footer.querySelector('.quest-dialogue-confirm:not(.is-quiet)').focus();
    },
    finish() {
      solved = onSolved;
      dialog.close();
    }
  });
  return true;
}
