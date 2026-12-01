const categories = [
  { id: 'staple', label: 'Basic', icon: '🍚', tint: '#f4e4b3', emoji: { '米饭': '🍚', '面条': '🍜', '烤红薯': '🍠', '馒头': '🥟' } },
  { id: 'meat', label: 'Meat', icon: '🍗', tint: '#f0d0c4', emoji: { '番茄炒蛋': '🍳', '葱姜鸡腿': '🍗', '红烧肉': '🥩', '香煎三文鱼': '🐟' } },
  { id: 'vegetable', label: 'Vegetable', icon: '🥬', tint: '#dce5cf', emoji: { '蒜蓉西兰花': '🥦', '清炒青菜': '🥬', '凉拌黄瓜': '🥒', '香菇豆腐': '🍄' } },
];

const newId = () => globalThis.crypto?.randomUUID?.() || `food-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const seedFoods = [
  { id: newId(), category: 'staple', name: '米饭', weight: '大米 100 克', ingredients: '大米 100 克，水适量', instructions: '淘洗大米，加水至合适刻度，按下煮饭键。' },
  { id: newId(), category: 'staple', name: '面条', weight: '面条 120 克', ingredients: '面条 120 克，青菜少许', instructions: '水烧开后下面条，煮至熟透，按口味加入调料。' },
  { id: newId(), category: 'staple', name: '烤红薯', weight: '红薯 1 个，约 200 克', ingredients: '红薯 1 个', instructions: '红薯洗净擦干，放入烤箱或空气炸锅烤至软糯。' },
  { id: newId(), category: 'meat', name: '番茄炒蛋', weight: '鸡蛋 2 个，番茄 200 克', ingredients: '鸡蛋 2 个，番茄 200 克，盐少许', instructions: '鸡蛋打散炒熟盛出。番茄炒软后倒回鸡蛋，调味翻匀。' },
  { id: newId(), category: 'meat', name: '葱姜鸡腿', weight: '鸡腿肉 250 克', ingredients: '鸡腿肉 250 克，葱姜适量', instructions: '鸡腿肉切块煎至变色，加入葱姜和少量水，焖熟后调味。' },
  { id: newId(), category: 'meat', name: '香煎三文鱼', weight: '三文鱼 180 克', ingredients: '三文鱼 180 克，黑胡椒、柠檬少许', instructions: '鱼肉擦干，两面撒盐和黑胡椒，中火煎至熟透，挤上柠檬汁。' },
  { id: newId(), category: 'vegetable', name: '蒜蓉西兰花', weight: '西兰花 200 克', ingredients: '西兰花 200 克，蒜 2 瓣', instructions: '西兰花切小朵焯水。蒜末炒香后加入西兰花，翻炒并调味。' },
  { id: newId(), category: 'vegetable', name: '清炒青菜', weight: '青菜 200 克', ingredients: '青菜 200 克，蒜 1 瓣', instructions: '热锅下蒜末炒香，放入青菜大火翻炒至断生，调味即可。' },
  { id: newId(), category: 'vegetable', name: '凉拌黄瓜', weight: '黄瓜 1 根，约 180 克', ingredients: '黄瓜 1 根，蒜、醋、香油适量', instructions: '黄瓜拍碎切段，加蒜末、醋、盐和少许香油拌匀。' },
];

const STORAGE_KEY = 'meal-spinner-preview-v1';
let foods = loadFoods();
let selection = Object.fromEntries(categories.map(category => [category.id, foods.find(food => food.category === category.id) || null]));
let editingCategory = null;
let editingFoodId = null;
let toastTimer;

const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const getCategory = id => categories.find(category => category.id === id);
const getFoods = category => foods.filter(food => food.category === category);
const emojiFor = food => getCategory(food.category).emoji[food.name] || getCategory(food.category).icon;

function loadFoods() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch (_) {}
  return seedFoods;
}

function saveFoods() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(foods));
}

function render() {
  $('#reels').innerHTML = categories.map(category => {
    const food = selection[category.id];
    const count = getFoods(category.id).length;
    return `<article class="reel" data-category="${category.id}">
      <div class="reel-category"><span class="reel-icon">${category.icon}</span> ${category.label}</div>
      <button class="reel-choice" data-detail="${food?.id || ''}" aria-label="${food ? `查看${esc(food.name)}详情` : '尚未添加候选'}">
        <span class="food-emoji">${food ? emojiFor(food) : '＋'}</span>
        <span class="food-name">${food ? esc(food.name) : '添加食物'}</span>
          <span class="reel-count">${count} options.</span>
      </button>
      <button class="reel-edit" data-edit="${category.id}">Edit</button>
    </article>`;
  }).join('');
  $('#reels').querySelectorAll('[data-detail]').forEach(button => button.addEventListener('click', () => showFood(button.dataset.detail)));
  $('#reels').querySelectorAll('[data-edit]').forEach(button => button.addEventListener('click', openEditor));
}

function renderEditor() {
  $('#editor-groups').innerHTML = categories.map(category => {
    const categoryFoods = getFoods(category.id);
    return `<section class="editor-group">
      <div class="group-heading"><span class="group-icon" style="background:${category.tint}">${category.icon}</span>${category.label}<span class="group-count">${categoryFoods.length} 项</span><button class="add-food" data-add="${category.id}">＋ 添加</button></div>
      ${categoryFoods.length ? categoryFoods.map(food => `<div class="food-row">
        <button class="food-row-edit" data-food="${food.id}"><span class="food-row-emoji">${emojiFor(food)}</span><span class="food-row-copy"><strong>${esc(food.name)}</strong><small>${esc(food.weight || '未填写克重')}</small></span><span class="edit-glyph">✎</span></button>
        <button class="delete-food" data-delete="${food.id}" aria-label="删除${esc(food.name)}">×</button>
      </div>`).join('') : `<div class="empty-group">还没有候选菜，点右上角添加一项。</div>`}
    </section>`;
  }).join('');
  $('#editor-groups').querySelectorAll('[data-add]').forEach(button => button.addEventListener('click', () => openFoodForm(button.dataset.add)));
  $('#editor-groups').querySelectorAll('[data-food]').forEach(button => button.addEventListener('click', () => openFoodForm(getFoodsById(button.dataset.food).category, button.dataset.food)));
  $('#editor-groups').querySelectorAll('[data-delete]').forEach(button => button.addEventListener('click', () => {
    const food = getFoodsById(button.dataset.delete);
    if (food && confirm(`删除「${food.name}」？`)) removeFood(button.dataset.delete);
  }));
}

function getFoodsById(id) { return foods.find(food => food.id === id); }
function openEditor() { renderEditor(); openOverlay('editor-overlay'); }
function openOverlay(id) { const overlay = document.getElementById(id); overlay.classList.add('open'); overlay.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
function closeOverlay(id) { const overlay = document.getElementById(id); overlay.classList.remove('open'); overlay.setAttribute('aria-hidden', 'true'); if (!document.querySelector('.overlay.open')) document.body.style.overflow = ''; }

function openFoodForm(category, id = null) {
  editingCategory = category;
  editingFoodId = id;
  const food = id ? getFoodsById(id) : null;
  const form = $('#food-form');
  form.reset();
  form.elements.name.value = food?.name || '';
  form.elements.weight.value = food?.weight || '';
  form.elements.ingredients.value = food?.ingredients || '';
  form.elements.instructions.value = food?.instructions || '';
  const label = getCategory(category);
  $('#form-category-label').textContent = `${label.label} · ${food ? 'EDIT ITEM' : 'NEW ITEM'}`;
  $('#form-title').textContent = food ? `编辑${label.label}` : `添加${label.label}`;
  openOverlay('form-overlay');
  setTimeout(() => form.elements.name.focus(), 240);
}

function showFood(id) {
  const food = getFoodsById(id);
  if (!food) return;
  const category = getCategory(food.category);
  $('#food-detail').innerHTML = `<div class="detail-top"><div class="detail-emoji" style="background:${category.tint}">${emojiFor(food)}</div><div><div class="detail-kicker">${category.label} · TODAY'S PICK</div><h2 class="detail-title" id="food-title">${esc(food.name)}</h2></div></div>
    <section class="detail-block"><div class="detail-label">⚖ 食材克重</div><div class="detail-copy ${food.weight ? '' : 'empty-copy'}">${esc(food.weight || '还没有填写克重')}</div></section>
    <section class="detail-block"><div class="detail-label">✳ 食材清单</div><div class="detail-copy ${food.ingredients ? '' : 'empty-copy'}">${esc(food.ingredients || '还没有填写食材')}</div></section>
    <section class="detail-block"><div class="detail-label">↗ 做法</div><div class="detail-copy ${food.instructions ? '' : 'empty-copy'}">${esc(food.instructions || '还没有填写做法')}</div></section>`;
  openOverlay('food-overlay');
}

function removeFood(id) {
  const food = getFoodsById(id);
  if (!food) return;
  foods = foods.filter(item => item.id !== id);
  if (selection[food.category]?.id === id) selection[food.category] = getFoods(food.category)[0] || null;
  saveFoods(); render(); renderEditor(); showToast(`已移除「${food.name}」`);
}

function showToast(message) {
  const toast = $('#toast'); toast.textContent = message; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 1900);
}

$('#open-editor').addEventListener('click', openEditor);
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => closeOverlay(button.dataset.close)));
document.querySelectorAll('.overlay').forEach(overlay => overlay.addEventListener('click', event => { if (event.target === overlay) closeOverlay(overlay.id); }));
document.addEventListener('keydown', event => { if (event.key === 'Escape') document.querySelectorAll('.overlay.open').forEach(overlay => closeOverlay(overlay.id)); });

$('#food-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  const existing = editingFoodId ? getFoodsById(editingFoodId) : null;
  const food = {
    id: existing?.id || newId(), category: editingCategory,
    name: form.elements.name.value.trim(), weight: form.elements.weight.value.trim(),
    ingredients: form.elements.ingredients.value.trim(), instructions: form.elements.instructions.value.trim(),
  };
  if (existing) foods = foods.map(item => item.id === existing.id ? food : item);
  else foods.push(food);
  if (selection[food.category]?.id === food.id || !selection[food.category]) selection[food.category] = food;
  saveFoods(); render(); closeOverlay('form-overlay'); renderEditor(); showToast(existing ? '菜品已更新' : '新菜已加入转盘');
});

let isSpinning = false;
async function spin() {
  if (isSpinning) return;
  if (categories.some(category => getFoods(category.id).length === 0)) {
    showToast('先给三个转盘都添加候选菜'); openEditor(); return;
  }
  isSpinning = true;
  $('#spin-button').disabled = true;
  $('#lever-button').classList.add('is-pulled');
  $('#lever-button').setAttribute('aria-pressed', 'true');
  $('#reels').classList.add('spinning');
  const rounds = 15;
  for (let turn = 0; turn < rounds; turn++) {
    for (const category of categories) selection[category.id] = getFoods(category.id)[Math.floor(Math.random() * getFoods(category.id).length)];
    render(); $('#reels').classList.add('spinning');
    await new Promise(resolve => setTimeout(resolve, 75 + turn * 8));
  }
  $('#reels').classList.remove('spinning');
  $('#spin-button').disabled = false;
  $('#lever-button').classList.remove('is-pulled');
  $('#lever-button').setAttribute('aria-pressed', 'false');
  isSpinning = false;
  showToast('好啦，今晚就吃这个！');
}
$('#spin-button').addEventListener('click', spin);

const lever = $('#lever-button');
let leverStartY = null;
let leverPulled = false;
lever.addEventListener('pointerdown', event => {
  if (isSpinning) return;
  leverStartY = event.clientY;
  leverPulled = false;
  lever.setPointerCapture(event.pointerId);
});
lever.addEventListener('pointermove', event => {
  if (leverStartY === null) return;
  const distance = Math.max(0, Math.min(46, event.clientY - leverStartY));
  lever.style.setProperty('--pull-y', `${distance}px`);
  if (distance > 14 && !leverPulled) { leverPulled = true; spin(); }
});
lever.addEventListener('pointerup', () => {
  if (leverStartY === null) return;
  if (!leverPulled) spin();
  leverStartY = null;
  setTimeout(() => lever.style.removeProperty('--pull-y'), 180);
});
lever.addEventListener('pointercancel', () => { leverStartY = null; lever.style.removeProperty('--pull-y'); });
lever.addEventListener('click', event => { if (event.detail === 0) spin(); });

render();
