// =================================
// 予定
// 担当：B
// =================================



// Googleカレンダー風の1日表示

const timeGrid = document.getElementById("timeGrid");
const allDayEvents = document.getElementById("allDayEvents");
const dateHeading = document.getElementById("dateHeading");
const eventDialog = document.getElementById("eventDialog");
const eventForm = document.getElementById("eventForm");

const titleInput = document.getElementById("eventTitle");
const endDateInput = document.getElementById("eventEndDate");
const startInput = document.getElementById("eventStart");
const endInput = document.getElementById("eventEnd");
const descriptionInput = document.getElementById("eventDescription");
const colorInput = document.getElementById("eventColor");
const formError = document.getElementById("formError");
const deleteBtn = document.getElementById("deleteBtn");

const allDayInput = document.getElementById("eventAllDay");
const timeFields = document.getElementById("timeFields");

// 終日のチェックに合わせて、時刻の入力欄を出し入れする
function updateTimeFields() {
    timeFields.classList.toggle("hidden", allDayInput.checked);
}

// 開始日を変えたら、終了日が前にならないように合わせる
dateInput.addEventListener("change", () => {
    if (!endDateInput.value || endDateInput.value < dateInput.value) {
        endDateInput.value = dateInput.value;
    }
});

// 選択中の日付
let selectedDate = new Date();

const params = new URLSearchParams(window.location.search);
const dateParam = params.get("date");

if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    const [year, month, day] = dateParam.split("-").map(Number);
    selectedDate = new Date(year, month - 1, day);
}

let editingId = null;
let events = [];

// チェックボックス
const workCheck = document.getElementById("workCheck");
const privateCheck = document.getElementById("privateCheck");

// 表示してよい分類か判定する
function isCategoryVisible(category) {
    if (category === "work") return workCheck.checked;
    if (category === "private") return privateCheck.checked;

    // 講義など、チェックボックスがない分類は常に表示
    return true;
}


// 日付を YYYY-MM-DD 形式にする
function toDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// 日本語の日付を作成
function formatJapaneseDate(date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekday = ["日", "月", "火", "水", "木", "金", "土"];

    return `${year}年${month}月${day}日（${weekday[date.getDay()]}）`;
}


// 時刻を分に変換
function minutesFromTime(time) {
    const [hours, minutes] = time.split(":").map(Number);

    return hours * 60 + minutes;
}

// 2026-12-09 を 12/9 の形にする
function shortDate(dateKey) {
    const [, month, day] = dateKey.split("-").map(Number);

    return `${month}/${day}`;
}

// カレンダーを表示
function renderSchedule() {
    dateHeading.textContent = formatJapaneseDate(selectedDate);

    const dateKey = toDateKey(selectedDate);

    dateInput.value = dateKey;
    allDayEvents.innerHTML = "";
    timeGrid.innerHTML = "";

    const todaysEvents = events
        // 開始日〜終了日の間なら、その日に表示する
        .filter(event => event.date <= dateKey && dateKey <= event.endDate)
        .filter(event => isCategoryVisible(event.color))
        // 前日から続く予定が、ちょうど0:00に終わるときは表示しない
        .filter(event =>
            event.allDay ||
            !(event.date !== dateKey &&
                event.endDate === dateKey &&
                event.end === "00:00")
        )
        // この日の分の開始・終了時刻に直す
        .map(event => {
            const isFirstDay = event.date === dateKey;
            const isLastDay = event.endDate === dateKey;

            const rangeText =
                event.date === event.endDate
                    ? `${event.start}～${event.end}`
                    : `${shortDate(event.date)} ${event.start}～` +
                    `${shortDate(event.endDate)} ${event.end}`;

            return {
                ...event,
                start: isFirstDay ? event.start : "00:00",
                end: isLastDay ? event.end : "23:59",
                rangeText: rangeText
            };
        })
        .sort((a, b) => a.start.localeCompare(b.start));
    // 終日の予定
    todaysEvents
        .filter(event => event.allDay)
        .forEach(event => {
            const item = document.createElement("div");

            item.className = `all-day-event color-${event.color}`;
            item.textContent = event.title;
            item.title = "クリックして編集";

            item.addEventListener("click", () => {
                openEditDialog(event.id);
            });

            allDayEvents.appendChild(item);
        });

    // 00:00～23:00の時間行を作成
    for (let hour = 0; hour < 24; hour++) {
        const row = document.createElement("div");
        row.className = "hour-row";

        const label = document.createElement("div");
        label.className = "hour-label";
        label.textContent = `${String(hour).padStart(2, "0")}:00`;

        const track = document.createElement("div");
        track.className = "hour-track";

        // 時間の行をダブルクリックして予定を作成
        track.addEventListener("dblclick", () => {
            const start = `${String(hour).padStart(2, "0")}:00`;
            openCreateDialog(dateKey, start);
        });

        row.append(label, track);
        timeGrid.appendChild(row);
    }

    const rows = [...timeGrid.querySelectorAll(".hour-row")];
    console.log("時間行の数:", rows.length);
    const rowHeight = rows[0]?.getBoundingClientRect().height || 64;

    // 時刻指定の予定を表示
    const timedEvents = todaysEvents.filter(event => !event.allDay);

    // 表示上の最小の高さ(44px)を、分に換算
    const minMinutes = (44 / rowHeight) * 60;

    // 各予定の開始・終了(分)を計算
    const items = timedEvents.map(event => {
        const start = minutesFromTime(event.start);
        const end = minutesFromTime(event.end);

        return {
            event,
            start,
            end,
            // 短い予定は最小の高さ分まで「占有している」とみなす
            visualEnd: Math.max(end, start + minMinutes),
            column: 0,
            columns: 1
        };
    });

    // 開始が早い順に並べる
    items.sort((a, b) => a.start - b.start || a.end - b.end);

    // かぶっている予定のグループごとに、列を割り当てる
    let group = [];
    let groupEnd = -1;

    function finishGroup() {
        const columnCount =
            Math.max(...group.map(item => item.column)) + 1;

        group.forEach(item => {
            item.columns = columnCount;
        });
    }

    items.forEach(item => {
        // 前のグループと重ならないなら、グループを確定する
        if (group.length > 0 && item.start >= groupEnd) {
            finishGroup();
            group = [];
            groupEnd = -1;
        }

        // 空いている一番左の列を探す
        const usedColumns = group
            .filter(other => other.visualEnd > item.start)
            .map(other => other.column);

        let column = 0;
        while (usedColumns.includes(column)) {
            column++;
        }

        item.column = column;
        group.push(item);
        groupEnd = Math.max(groupEnd, item.visualEnd);
    });

    if (group.length > 0) {
        finishGroup();
    }

    // 予定を画面に配置する
    items.forEach(item => {
        const event = item.event;

        // 開始時刻の時間行の中での位置
        const top = ((item.start % 60) / 60) * rowHeight;

        // 予定の長さに合わせて高さを設定
        const height = Math.max(
            ((item.end - item.start) / 60) * rowHeight,
            44
        );

        const block = document.createElement("button");

        block.type = "button";
        block.className = `event-block color-${event.color}`;
        block.style.top = `${top}px`;
        block.style.height = `${height}px`;

        // かぶっている予定は、横に並べる
        const widthPercent = 100 / item.columns;
        block.style.left = `calc(${widthPercent * item.column}% + 4px)`;
        block.style.right = "auto";
        block.style.width = `calc(${widthPercent}% - 8px)`;

        block.innerHTML = "<strong></strong><span></span>";

        block.querySelector("strong").textContent = event.title;

        block.querySelector("span").textContent =
            `${event.rangeText}` +
            (event.description ? ` ・ ${event.description}` : "");

        block.title = "クリックして編集";

        block.addEventListener("click", () => {
            openEditDialog(event.id);
        });

        // 開始時刻の行に配置
        const targetRow = rows[Math.min(Math.floor(item.start / 60), 23)];

        targetRow.querySelector(".hour-track").appendChild(block);
    });
}


// 新しい予定を作成する画面
function openCreateDialog(date = toDateKey(selectedDate), start = "09:00") {
    editingId = null;

    eventForm.reset();

    document.getElementById("dialogTitle").textContent = "予定を作成";

    dateInput.value = date;
    endDateInput.value = date;
    startInput.value = start;

    const startMinutes = minutesFromTime(start);
    const endMinutes = Math.min(startMinutes + 60, 23 * 60 + 59);

    endInput.value =
        `${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:` +
        `${String(endMinutes % 60).padStart(2, "0")}`;

    colorInput.value = "work";
    allDayInput.checked = false;
    updateTimeFields();
    deleteBtn.classList.add("hidden");
    formError.textContent = "";

    eventDialog.showModal();
    titleInput.focus();
}


// 既存の予定を編集する画面
function openEditDialog(id) {
    const event = events.find(item => item.id === id);

    if (!event) return;

    editingId = id;

    document.getElementById("dialogTitle").textContent = "予定を編集";

    titleInput.value = event.title;
    dateInput.value = event.date;
    startInput.value = event.allDay ? "09:00" : event.start;
    endInput.value = event.allDay ? "10:00" : event.end;
    descriptionInput.value = event.description || "";
    colorInput.value = event.color;
    allDayInput.checked = event.allDay;
    updateTimeFields();

    deleteBtn.classList.remove("hidden");
    formError.textContent = "";

    eventDialog.showModal();
}


// PHPに予定データを送信する
async function sendScheduleData(data) {
    try {
        const response = await fetch(
            "/calender/php/schedule.php",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },

                // user_idは送信しない
                // schedule.phpがセッションから取得する
                body: JSON.stringify(data)
            }
        );

        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch (error) {
            console.error(
                "schedule.phpから返された内容:",
                responseText
            );

            formError.textContent =
                "PHPから正しいJSONが返されませんでした。";

            return null;
        }

        // PHPセッションにuser_idがない場合
        if (
            response.status === 401 ||
            result.status === "login_required"
        ) {
            formError.textContent =
                result.message || "ログインしてください。";

            return null;
        }

        if (!response.ok) {
            throw new Error(
                result.message ||
                `HTTPエラー: ${response.status}`
            );
        }

        return result;

    } catch (error) {
        console.error(error);

        formError.textContent =
            error.message ||
            "サーバーとの通信に失敗しました。";

        return null;
    }
}




async function loadSchedules() {
    // まず時間行を表示する
    events = [];
    renderSchedule();

    // データベースから予定を読み込む
    const result = await sendScheduleData({
        action: "select"
    });

    if (!Array.isArray(result)) {
        if (formError) {
            formError.textContent =
                result?.message || "予定を読み込めませんでした。";
        }
        return;
    }

    events = result.map(item => ({
        id: Number(item.id),
        title: item.title,
        date: String(item.start_time).slice(0, 10),
        endDate: String(item.end_time).slice(0, 10),
        start: String(item.start_time).slice(11, 16),
        end: String(item.end_time).slice(11, 16),
        description: item.description || "",
        color: item.category || "work",
        allDay: Number(item.all_day) === 1
    }));

    // 予定を再表示する
    renderSchedule();
}



// 予定を保存・変更
eventForm.addEventListener("submit", async event => {
    event.preventDefault();

    const title = titleInput.value.trim();
    const date = dateInput.value;
    const endDate = endDateInput.value;
    const allDay = allDayInput.checked;

    // 終日のときは時刻を固定する
    const start = allDay ? "00:00" : startInput.value;
    const end = allDay ? "23:59" : endInput.value;

    if (!title || !date || !endDate || !start || !end) {
        formError.textContent = "必要な項目を入力してください。";
        return;
    }

    if (endDate < date) {
        formError.textContent =
            "終了日は開始日以降にしてください。";
        return;
    }

    // 同じ日の予定だけ、時刻の前後を確認する
    if (endDate === date && end <= start) {
        formError.textContent =
            "終了時刻は開始時刻より後にしてください。";
        return;
    }

    const data = {
        action: editingId === null ? "insert" : "update",
        title: title,
        description: descriptionInput.value.trim(),
        start_time: `${date} ${start}:00`,
        end_time: `${endDate} ${end}:00`,
        category: colorInput.value,
        all_day: allDay ? 1 : 0
    };
    if (editingId !== null) {
        data.schedule_id = editingId;
    }

    const result = await sendScheduleData(data);

    if (!result || result.status !== "success") {
        formError.textContent =
            result?.message || "予定を変更できませんでした。";
        return;
    }

    selectedDate = new Date(`${date}T12:00:00`);

    eventDialog.close();
    await loadSchedules();
});


// 予定を削除
deleteBtn.addEventListener("click", async () => {
    if (editingId === null) return;

    const result = await sendScheduleData({
        action: "delete",
        schedule_id: editingId
    });

    if (!result || result.status !== "success") {
        formError.textContent =
            result?.message || "予定を削除できませんでした。";
        return;
    }

    eventDialog.close();
    await loadSchedules();
});


// ダイアログを閉じる
function closeDialog() {
    eventDialog.close();
}

document.getElementById("closeDialogBtn")
    .addEventListener("click", closeDialog);

document.getElementById("cancelBtn")
    .addEventListener("click", closeDialog);


// 予定追加ボタン
document.getElementById("addBtn").addEventListener("click", () => {
    openCreateDialog();
});


// 前の日
document.getElementById("prevBtn").addEventListener("click", () => {
    selectedDate.setDate(selectedDate.getDate() - 1);
    renderSchedule();
});


// 次の日
document.getElementById("nextBtn").addEventListener("click", () => {
    selectedDate.setDate(selectedDate.getDate() + 1);
    renderSchedule();
});


// 今日
document.getElementById("todayBtn").addEventListener("click", () => {
    selectedDate = new Date();
    renderSchedule();
});


// カレンダー画面に戻る
document.getElementById("backBtn").addEventListener("click", () => {
    window.history.back();
});


// メニューボタン（仮）
document.getElementById("menuBtn").addEventListener("click", () => {
    alert("メニュー機能は後から追加できます。");
});

// 表示する予定の切り替え
workCheck.addEventListener("change", renderSchedule);
privateCheck.addEventListener("change", renderSchedule);


// 初期表示
loadSchedules();
