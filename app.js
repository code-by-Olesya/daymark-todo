(() => {
  "use strict";

  const STORAGE_KEY = "daymark-tasks-v1";
  const elements = {
    form: document.querySelector("#task-form"),
    input: document.querySelector("#task-input"),
    taskList: document.querySelector("#task-list"),
    emptyState: document.querySelector("#empty-state"),
    emptyTitle: document.querySelector("#empty-title"),
    emptyDescription: document.querySelector("#empty-description"),
    emptyCta: document.querySelector("#empty-cta"),
    formHint: document.querySelector("#form-hint"),
    toast: document.querySelector("#toast"),
    totalCount: document.querySelector("#total-count"),
    activeCount: document.querySelector("#active-count"),
    completedCount: document.querySelector("#completed-count"),
    headingCount: document.querySelector("#heading-count"),
    allTabCount: document.querySelector("#all-tab-count"),
    listSummary: document.querySelector("#list-summary"),
    clearCompleted: document.querySelector("#clear-completed"),
    progressPercent: document.querySelector("#progress-percent"),
    progressRing: document.querySelector("#progress-ring"),
    progressTitle: document.querySelector("#progress-title"),
    progressDescription: document.querySelector("#progress-description"),
    progressFraction: document.querySelector("#progress-fraction"),
    miniProgressFill: document.querySelector("#mini-progress-fill"),
    nextTaskTitle: document.querySelector("#next-task-title"),
    nextTaskDescription: document.querySelector("#next-task-description"),
    nextTaskStatus: document.querySelector("#next-task-status"),
    currentDate: document.querySelector("#current-date"),
    calendarGrid: document.querySelector("#calendar-grid"),
    calendarMonthLabel: document.querySelector("#calendar-month-label"),
    calendarPrev: document.querySelector("#calendar-prev"),
    calendarNext: document.querySelector("#calendar-next"),
    calendarToday: document.querySelector("#calendar-today"),
    calendarWidget: document.querySelector("#calendar-widget"),
    mobileCalendarTrigger: document.querySelector("#mobile-calendar-trigger"),
    mobileSelectedDate: document.querySelector("#mobile-selected-date")
  };

  const today = new Date();
  const todayKey = toDateKey(today);
  let selectedDate = todayKey;
  let visibleMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  let tasks = loadTasks();
  let currentFilter = "all";
  let toastTimer;

  function toDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function isValidDateKey(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  function dateFromKey(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function loadTasks() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return [];
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) return [];
      // Older Daymark tasks had no date. Keep them on the current day.
      return parsed
        .filter((task) => task && typeof task.id === "string" && typeof task.text === "string")
        .map((task) => ({
          id: task.id,
          text: task.text.slice(0, 120),
          completed: Boolean(task.completed),
          createdAt: Number.isFinite(task.createdAt) ? task.createdAt : Date.now(),
          scheduledDate: isValidDateKey(task.scheduledDate) ? task.scheduledDate : todayKey
        }));
    } catch (error) {
      console.warn("Не удалось прочитать сохранённые задачи:", error);
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      return true;
    } catch (error) {
      console.error("Не удалось сохранить задачи:", error);
      return false;
    }
  }

  function notifySave(saved, successMessage) {
    showToast(saved ? successMessage : "Изменения применены, но браузер не смог их сохранить.");
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function formatDate(timestamp) {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date(timestamp));
  }

  function formatSelectedDate(key, options = {}) {
    const date = dateFromKey(key);
    return new Intl.DateTimeFormat("ru-RU", {
      weekday: options.short ? undefined : "long",
      day: "numeric",
      month: options.short ? "short" : "long",
      ...(options.year ? { year: "numeric" } : {})
    }).format(date);
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => elements.toast.classList.remove("is-visible"), 2600);
  }

  function getSelectedTasks() {
    return tasks.filter((task) => task.scheduledDate === selectedDate);
  }

  function getVisibleTasks() {
    const selectedTasks = getSelectedTasks();
    if (currentFilter === "active") return selectedTasks.filter((task) => !task.completed);
    if (currentFilter === "completed") return selectedTasks.filter((task) => task.completed);
    return selectedTasks;
  }

  function createTaskElement(task) {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " is-completed" : ""}`;
    item.dataset.taskId = task.id;

    const checkbox = document.createElement("button");
    checkbox.className = "task-check";
    checkbox.type = "button";
    checkbox.setAttribute("aria-label", task.completed ? `Вернуть задачу «${task.text}» в активные` : `Отметить задачу «${task.text}» выполненной`);
    checkbox.setAttribute("aria-pressed", String(task.completed));
    checkbox.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8 3.1 3.1L13 4.6"/></svg>';
    checkbox.addEventListener("click", () => toggleTask(task.id));

    const body = document.createElement("div");
    body.className = "task-body";
    const title = document.createElement("span");
    title.className = "task-title";
    title.textContent = task.text;
    const meta = document.createElement("span");
    meta.className = "task-meta";
    meta.textContent = `Добавлена · ${formatDate(task.createdAt)}`;
    body.append(title, meta);

    const status = document.createElement("span");
    status.className = "task-status";
    status.textContent = task.completed ? "Готово" : "В работе";

    const removeButton = document.createElement("button");
    removeButton.className = "delete-task";
    removeButton.type = "button";
    removeButton.setAttribute("aria-label", `Удалить задачу «${task.text}»`);
    removeButton.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2m3 0-.7 10H5.7L5 6m3 3v4m4-4v4"/></svg>';
    removeButton.addEventListener("click", () => deleteTask(task.id));

    item.append(checkbox, body, status, removeButton);
    return item;
  }

  function renderTasks() {
    const selectedTasks = getSelectedTasks();
    const visibleTasks = getVisibleTasks();
    elements.taskList.replaceChildren(...visibleTasks.map(createTaskElement));

    const noTasks = selectedTasks.length === 0;
    const noFilteredTasks = !noTasks && visibleTasks.length === 0;
    elements.emptyState.classList.toggle("is-visible", visibleTasks.length === 0);
    elements.taskList.hidden = visibleTasks.length === 0;

    if (noTasks) {
      elements.emptyTitle.textContent = "На этот день пока нет задач.";
      elements.emptyDescription.textContent = "Добавьте задачу — она сохранится именно на выбранную дату.";
      elements.emptyCta.hidden = false;
    } else if (noFilteredTasks && currentFilter === "active") {
      elements.emptyTitle.textContent = "Всё выполнено. Отличная работа!";
      elements.emptyDescription.textContent = "Активных задач на этот день не осталось.";
      elements.emptyCta.hidden = true;
    } else if (noFilteredTasks && currentFilter === "completed") {
      elements.emptyTitle.textContent = "Здесь появятся ваши победы.";
      elements.emptyDescription.textContent = "Отмечайте задачи выполненными — они будут собраны здесь.";
      elements.emptyCta.hidden = true;
    }

    const total = selectedTasks.length;
    const completed = selectedTasks.filter((task) => task.completed).length;
    const active = total - completed;
    elements.totalCount.textContent = total;
    elements.activeCount.textContent = active;
    elements.completedCount.textContent = completed;
    elements.headingCount.textContent = total;
    elements.allTabCount.textContent = total;
    elements.clearCompleted.disabled = completed === 0;
    elements.listSummary.textContent = total === 0
      ? "На выбранный день задач пока нет"
      : `На этот день ${total} · осталось ${active}`;

    document.querySelectorAll(".filter-tab").forEach((tab) => {
      const selected = tab.dataset.filter === currentFilter;
      tab.classList.toggle("is-selected", selected);
      tab.setAttribute("aria-pressed", String(selected));
    });

    renderProgress(total, completed, active, selectedTasks);
  }

  function renderProgress(total, completed, active, selectedTasks) {
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    const circumference = 2 * Math.PI * 76;
    elements.progressPercent.innerHTML = `${percent}<span>%</span>`;
    elements.progressRing.style.strokeDasharray = String(circumference);
    elements.progressRing.style.strokeDashoffset = String(circumference * (1 - percent / 100));
    elements.progressRing.setAttribute("aria-label", `Выполнено ${percent} процентов задач`);
    elements.progressFraction.textContent = `${completed} / ${total}`;
    elements.miniProgressFill.style.width = `${percent}%`;

    if (total === 0) {
      elements.progressTitle.innerHTML = "Всё начинается<br>с первого шага.";
      elements.progressDescription.textContent = "Добавьте задачи на выбранную дату и отмечайте выполненные.";
    } else if (active === 0) {
      elements.progressTitle.innerHTML = "Вы сделали<br>это. Браво!";
      elements.progressDescription.textContent = "Все задачи на этот день выполнены. Найдите минутку порадоваться результату.";
    } else if (percent >= 60) {
      elements.progressTitle.innerHTML = "Вы уже близко<br>к финишу.";
      elements.progressDescription.textContent = "Отличный темп. Ещё немного — и план на этот день будет закрыт.";
    } else if (percent > 0) {
      elements.progressTitle.innerHTML = "Хорошее начало<br>положено.";
      elements.progressDescription.textContent = "Продолжайте в своём ритме. Каждый отмеченный пункт — маленькая победа.";
    } else {
      elements.progressTitle.innerHTML = "Всё начинается<br>с первого шага.";
      elements.progressDescription.textContent = "Выберите одну задачу и начните с неё. Не нужно делать всё сразу.";
    }

    const nextTask = selectedTasks.find((task) => !task.completed);
    if (nextTask) {
      elements.nextTaskTitle.textContent = nextTask.text;
      elements.nextTaskDescription.textContent = "Ваша следующая активная задача на выбранный день.";
      elements.nextTaskStatus.textContent = "Ждёт вашего внимания";
    } else if (total > 0) {
      elements.nextTaskTitle.textContent = "Все задачи закрыты!";
      elements.nextTaskDescription.textContent = "Вы выполнили всё, что запланировали на этот день.";
      elements.nextTaskStatus.textContent = "План выполнен";
    } else {
      elements.nextTaskTitle.textContent = "Выберите главное.";
      elements.nextTaskDescription.textContent = "Запишите сюда то, что хотите успеть в выбранную дату.";
      elements.nextTaskStatus.textContent = "Всё начинается с идеи";
    }
  }

  function renderCalendar() {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const cells = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;
    const monthText = new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" }).format(firstDay);
    elements.calendarMonthLabel.textContent = monthText.charAt(0).toLocaleUpperCase("ru-RU") + monthText.slice(1);

    const dayButtons = [];
    for (let cell = 0; cell < cells; cell += 1) {
      const dayNumber = cell - mondayOffset + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) {
        const blank = document.createElement("span");
        blank.className = "calendar-empty";
        blank.setAttribute("aria-hidden", "true");
        dayButtons.push(blank);
        continue;
      }

      const date = new Date(year, month, dayNumber);
      const key = toDateKey(date);
      const dayTasks = tasks.filter((task) => task.scheduledDate === key).length;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "calendar-day";
      button.dataset.date = key;
      button.classList.toggle("is-today", key === todayKey);
      button.classList.toggle("is-selected", key === selectedDate);
      button.classList.toggle("has-tasks", dayTasks > 0);
      button.setAttribute("aria-pressed", String(key === selectedDate));
      button.setAttribute("aria-label", `${formatSelectedDate(key)}${dayTasks ? `, задач: ${dayTasks}` : ""}`);

      const number = document.createElement("span");
      number.className = "calendar-day-number";
      number.textContent = dayNumber;
      button.append(number);
      if (dayTasks > 0) {
        const count = document.createElement("span");
        count.className = "calendar-task-count";
        count.textContent = dayTasks > 9 ? "9+" : String(dayTasks);
        button.append(count);
      }
      button.addEventListener("click", () => selectDate(key));
      dayButtons.push(button);
    }
    elements.calendarGrid.replaceChildren(...dayButtons);
    elements.calendarToday.classList.toggle("is-current", selectedDate === todayKey);
    elements.mobileSelectedDate.textContent = formatSelectedDate(selectedDate, { short: true });
    elements.mobileCalendarTrigger.setAttribute("aria-label", `Выбрать дату. Сейчас выбрано: ${formatSelectedDate(selectedDate)}`);
  }

  function selectDate(key) {
    if (!isValidDateKey(key)) return;
    selectedDate = key;
    visibleMonth = new Date(dateFromKey(key).getFullYear(), dateFromKey(key).getMonth(), 1);
    currentFilter = "all";
    elements.currentDate.textContent = `ВАШ ПЛАН · ${formatSelectedDate(selectedDate).toLocaleUpperCase("ru-RU")}`;
    elements.input.placeholder = `Что важно сделать · ${formatSelectedDate(selectedDate, { short: true })}?`;
    elements.calendarWidget.classList.remove("is-open");
    elements.mobileCalendarTrigger.setAttribute("aria-expanded", "false");
    renderCalendar();
    renderTasks();
  }

  function addTask(text) {
    const trimmed = text.trim();
    if (!trimmed) {
      elements.formHint.textContent = "Напишите, что нужно сделать — пустую задачу добавить нельзя.";
      elements.formHint.style.color = "var(--danger)";
      elements.input.focus();
      return;
    }

    tasks.unshift({
      id: createId(),
      text: trimmed.slice(0, 120),
      completed: false,
      createdAt: Date.now(),
      scheduledDate: selectedDate
    });
    const saved = saveTasks();
    currentFilter = "all";
    elements.form.reset();
    elements.formHint.textContent = "Нажмите Enter, чтобы добавить задачу";
    elements.formHint.style.color = "";
    renderCalendar();
    renderTasks();
    elements.input.focus();
    notifySave(saved, `Задача добавлена · ${formatSelectedDate(selectedDate, { short: true })}`);
  }

  function toggleTask(id) {
    const task = tasks.find((item) => item.id === id && item.scheduledDate === selectedDate);
    if (!task) return;
    task.completed = !task.completed;
    const saved = saveTasks();
    renderTasks();
    notifySave(saved, task.completed ? "Задача отмечена выполненной" : "Задача снова активна");
  }

  function deleteTask(id) {
    const task = tasks.find((item) => item.id === id && item.scheduledDate === selectedDate);
    if (!task) return;
    tasks = tasks.filter((item) => item.id !== id);
    const saved = saveTasks();
    renderCalendar();
    renderTasks();
    notifySave(saved, "Задача удалена");
  }

  function clearCompleted() {
    const completedCount = getSelectedTasks().filter((task) => task.completed).length;
    if (completedCount === 0) return;
    tasks = tasks.filter((item) => item.scheduledDate !== selectedDate || !item.completed);
    const saved = saveTasks();
    if (currentFilter === "completed") currentFilter = "all";
    renderCalendar();
    renderTasks();
    notifySave(saved, `Удалено выполненных задач: ${completedCount}`);
  }

  elements.form.addEventListener("submit", (event) => {
    event.preventDefault();
    addTask(elements.input.value);
  });

  elements.input.addEventListener("input", () => {
    elements.formHint.textContent = "Нажмите Enter, чтобы добавить задачу";
    elements.formHint.style.color = "";
  });

  document.querySelectorAll(".filter-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      currentFilter = tab.dataset.filter;
      renderTasks();
    });
  });

  elements.clearCompleted.addEventListener("click", clearCompleted);
  elements.emptyCta.addEventListener("click", () => elements.input.focus());
  elements.calendarPrev.addEventListener("click", () => {
    visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
    renderCalendar();
  });
  elements.calendarNext.addEventListener("click", () => {
    visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
    renderCalendar();
  });
  elements.calendarToday.addEventListener("click", () => selectDate(todayKey));
  elements.mobileCalendarTrigger.addEventListener("click", () => {
    const isOpen = elements.calendarWidget.classList.toggle("is-open");
    elements.mobileCalendarTrigger.setAttribute("aria-expanded", String(isOpen));
  });

  elements.currentDate.textContent = `ВАШ ПЛАН · ${formatSelectedDate(selectedDate).toLocaleUpperCase("ru-RU")}`;
  elements.input.placeholder = `Что важно сделать · ${formatSelectedDate(selectedDate, { short: true })}?`;
  renderCalendar();
  renderTasks();
})();
