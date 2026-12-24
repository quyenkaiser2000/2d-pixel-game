// Only positions live here. Edges and their direction come from skillTreeNodes().requires.
import {daoSkills} from '../skills/dao-catalog.js';

const chain = dao => daoSkills.filter(skill => skill.dao === dao).map(skill => skill.id);
const khi = chain('khi'), anh = chain('anh'), cuong = chain('cuong');
const swords = [
  ['luong-nghi-hoi-kiem', 'linh-kiem-ho-than', 'tang-phong-bo', 'kim-lang-phe', 'kiem-khi'],
  ['kiem-dan-tinh-ha', 'kiem-vuc', 'ngu-kiem-phi-hong', 'nhat-kiem-cach-the', 'kiem-khi-ho-the'],
  [khi[0], null, 'van-kiem-quy-tong', 'thien-kiem-tram', 'thien-kiem-liet-dia'],
  [khi[1], null, ...anh],
  [khi[2], null, ...cuong]
];
const narrowSwords = [
  ['kim-lang-phe', 'tang-phong-bo', 'linh-kiem-ho-than'],
  ['nhat-kiem-cach-the', 'ngu-kiem-phi-hong', 'kiem-khi'],
  ['thien-kiem-tram', 'van-kiem-quy-tong', 'kiem-khi-ho-the'],
  ['thien-kiem-liet-dia', 'luong-nghi-hoi-kiem'],
  [null, 'kiem-dan-tinh-ha', 'kiem-vuc'],
  khi, anh, cuong
];

// Cột đầu tiên dành cho ba võ kỹ của đạo. Đổi hàng thành cột để vừa ba ô ngang trên điện thoại.
const daoColumns = {
  khi:[khi, ['tang-phong-bo', 'ngu-kiem-phi-hong', 'van-kiem-quy-tong'],
    ['luong-nghi-hoi-kiem', 'kiem-dan-tinh-ha', 'thien-kiem-tram'],
    ['kiem-khi', 'kiem-vuc', 'thien-kiem-liet-dia']],
  anh:[anh, ['tang-phong-bo', 'ngu-kiem-phi-hong', 'thien-kiem-tram'],
    ['kiem-khi', 'nhat-kiem-cach-the', 'linh-kiem-ho-than']],
  cuong:[cuong, ['tang-phong-bo', 'ngu-kiem-phi-hong', 'thien-kiem-tram'],
    ['kiem-khi', 'kiem-khi-ho-the', 'thien-kiem-liet-dia'],
    ['luong-nghi-hoi-kiem', 'kiem-vuc', 'linh-kiem-ho-than']]
};

function daoRows(dao, narrow) {
  const columns = daoColumns[dao];
  return narrow ? columns : columns[0].map((_, i) => columns.map(column => column[i]));
}

export function ancestors(nodes, id, result = new Set()) {
  for (const parent of nodes.get(id)?.requires ?? []) {
    if (!nodes.has(parent) || result.has(parent)) continue;
    result.add(parent);
    ancestors(nodes, parent, result);
  }
  return result;
}

function chunk(items, count) {
  const rows = [];
  for (let i = 0; i < items.length; i += count) rows.push(items.slice(i, i + count));
  return rows;
}

export function treeRows(nodes, section, narrow) {
  const ids = [...nodes.keys()];
  const dao = section.startsWith('dao-') && section.slice(4);
  if (section === 'active' || Object.hasOwn(daoColumns, dao)) {
    const grid = dao ? daoRows(dao, narrow) : (narrow ? narrowSwords : swords);
    const placed = new Set(grid.flat());
    const rows = grid.map(row => row.map(id => nodes.has(id) ? id : null)).filter(row => row.some(Boolean));
    return [...rows,
      ...chunk(ids.filter(id => !placed.has(id)), grid[0].length)];
  }
  if (section === 'passive') return chunk(ids, narrow ? 3 : 5);
  if (section === 'foundation') {
    // Keep the two skills in each discipline in the same column.
    const columns = [...new Set([...nodes.values()].map(node => node.branch))]
      .map(branch => ids.filter(id => nodes.get(id).branch === branch));
    return chunk(columns, narrow ? 3 : 5).flatMap(group =>
      Array.from({length:Math.max(...group.map(column => column.length))},
        (_, row) => group.map(column => column[row])));
  }
  // A single branch still includes the preceding skills from other branches.
  // Skills outside any chain go last, so they never push a parent away from its child.
  const linked = new Set(ids.flatMap(id => nodes.get(id).requires.length ? [id, ...nodes.get(id).requires] : []));
  const rows = [];
  for (const id of ids) {
    if (!linked.has(id)) continue;
    const depth = ancestors(nodes, id).size;
    (rows[depth] ??= []).push(id);
  }
  return [...rows.flatMap(row => chunk(row, 3)), ...chunk(ids.filter(id => !linked.has(id)), 3)];
}

function connection(from, to) {
  const x = from.x, dest = to.x;
  if (from.y === to.y) {
    const dir = Math.sign(dest - x);
    const end = dest - dir * (to.radius + 9);
    const route = 'M' + (x + dir * (from.radius + 6)) + ' ' + from.cy + 'H' + end;
    const arrow = 'm' + (-dir * 5) + ' -4l' + (dir * 5) + ' 4 ' + (-dir * 5) + ' 4';
    return {route, arrow};
  }
  const y = from.bottom + 3, end = to.y - 7;
  const mid = Math.round((y + end) / 2);
  const r = Math.min(9, Math.max(0, mid - y - 2)), turn = Math.sign(dest - x) * r;
  const route = 'M' + x + ' ' + y + (x === dest ? '' :
    'V' + (mid - r) + 'Q' + x + ' ' + mid + ' ' + (x + turn) + ' ' + mid +
    'H' + (dest - turn) + 'Q' + dest + ' ' + mid + ' ' + dest + ' ' + (mid + r)) +
    'V' + end;
  return {route, arrow:'m-4 -5l4 5 4 -5'};
}

export function drawConnections(layer, nodes, selected, trail) {
  const svg = layer.querySelector('svg');
  const box = layer.getBoundingClientRect();
  if (!box.width) return;
  const positions = new Map();
  for (const button of layer.parentElement.querySelectorAll('[data-tree-node]')) {
    const icon = button.querySelector('.skills-art').getBoundingClientRect();
    positions.set(button.dataset.treeNode, {
      x:Math.round(icon.left + icon.width / 2 - box.left), y:Math.round(icon.top - box.top),
      cy:Math.round(icon.top + icon.height / 2 - box.top), radius:icon.width / 2,
      bottom:Math.round(button.getBoundingClientRect().bottom - box.top),
      learned:button.dataset.state === 'learned'
    });
  }
  const paths = [], sparks = [];
  for (const [id, node] of nodes) {
    for (const parent of node.requires) {
      if (!positions.has(parent) || !positions.has(id)) continue;
      const path = document.createElementNS(svg.namespaceURI, 'path');
      const target = positions.get(id);
      const {route, arrow} = connection(positions.get(parent), target);
      const active = id === selected || trail.has(id);
      path.setAttribute('d', route + arrow);
      path.dataset.to = id;
      path.classList.toggle('on-route', active);
      paths.push(path);

      // Use the same measured route for the light sprite, stopping before the arrowhead.
      if (!active && !target.learned) continue;
      const spark = document.createElement('span');
      spark.className = active ? 'skills-spark is-gold' : 'skills-spark';
      spark.style.offsetPath = 'path("' + route + '")';
      spark.style.animationDelay = (-.57 * sparks.length) + 's';
      sparks.push(spark);
    }
  }
  svg.replaceChildren(...paths);
  layer.replaceChildren(svg, ...sparks);
}
