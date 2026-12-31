const glassIcons = {
  arrow: '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>',
  right: '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>',
};
function creatorToday() {
  const tasks = getTodoStats(todayISO());
  return `<section class="desk-block home-tasks">
    <div class="desk-head"><h2>Today’s To-Do</h2><button class="cx-link" onclick="todoSelectedDate=todayISO();todoFilter='ALL';navigate('todo')">View all</button></div>
    <div class="task-meter"><i style="width:${tasks.pct}%"></i></div>
    <small>${tasks.total ? tasks.done+' of '+tasks.total+' completed' : 'No tasks for today yet'}</small>
    <form onsubmit="event.preventDefault();todoSelectedDate=todayISO();todoFilter='ALL';addTodoFromInput()">
      <input class="input" id="todo-input" aria-label="New task" placeholder="Add a task for today…" required>
      ${forest.choices('home-kind')}
      <button class="cx-primary add-entry">${ICONS.plus}<span>Add</span></button>
    </form>
    ${tasks.list.map(t=>`<button class="cx-check" data-todo="${esc(t.id)}" aria-pressed="${t.done}" onclick="toggleTodo('${t.id}')"><span>${esc(t.text)}</span><b>${t.done?ICONS.check:''}</b></button>`).join('')}
  </section>`;
}
function creatorHome() {
  return `<div class="studio-shell">
    ${plus14.shortcuts()}
    <div class="workspace-content">
      ${challenges.banner()}
      <div class="today-pane">${creatorToday()}${boundaries.card(todayISO())}</div>
    </div>
    <footer class="studio-foot"><button onclick="navigate('overview')">Workspace overview ${glassIcons.arrow}</button></footer>
  </div>`;
}
