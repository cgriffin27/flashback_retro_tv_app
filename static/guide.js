let channelsData = [];
let currentIndex = 0;
let hasTunedIn = false;
let userMuted = false;

const splashScreen = document.getElementById("splash-screen");
const guideOverlay = document.getElementById("guide-overlay");
const player = document.getElementById("tv-player");
const osd = document.getElementById("channel-osd");
const miniNowTitle = document.getElementById("mini-now-title");
const dockChannelLabel = document.getElementById("dock-channel-label");
const guideList = document.getElementById("guide-list");
const muteBtn = document.getElementById("mute-btn");
const volumeSlider = document.getElementById("volume-slider");
const aspectBtn = document.getElementById("aspect-btn");

async function fetchGuide() {
    const response = await fetch("/api/guide");
    channelsData = await response.json();
    renderGuide();
    tuneToChannel(currentIndex, false);
}

function tuneToChannel(index, shouldPlay = hasTunedIn) {
    if (!channelsData.length) return;
    currentIndex = (index + channelsData.length) % channelsData.length;
    const ch = channelsData[currentIndex];
    const show = ch.now_playing;

    osd.textContent = `CH ${ch.number} - ${ch.name}`;
    miniNowTitle.textContent = `CH ${ch.number} ${ch.name} • ${show.title}`;
    dockChannelLabel.textContent = `${ch.number} ${ch.name}`;

    player.src = show.url;
    player.onloadedmetadata = () => {
        player.currentTime = show.offset || 0;
        if (shouldPlay) {
            player.muted = userMuted;
            updateMuteUI();
            player.play().catch((err) => {
                console.warn("Playback blocked:", err);
            });
        }
    };

    renderGuide();
}

function renderGuide() {
    guideList.innerHTML = "";
    channelsData.forEach((ch, idx) => {
        const row = document.createElement("div");
        row.className = "guide-row" + (idx === currentIndex ? " active" : "");

        const upcomingItems = ch.now_playing.upcoming || [];
        const upcomingText = upcomingItems
            .map(item => `<strong>${item.start_time}</strong> ${item.title}`)
            .join(" &nbsp;&bull;&nbsp; ");

        row.innerHTML = `
            <div class="ch-num">${ch.number}</div>
            <div class="ch-name">${ch.name}</div>
            <div class="ch-program">
                <strong>NOW:</strong> ${ch.now_playing.title}
                <span class="ch-next-inline">${upcomingText}</span>
            </div>
        `;
        row.onclick = () => {
            fetchAndTune(idx);
            toggleGuide(false);
        };
        guideList.appendChild(row);
    });
}

async function fetchAndTune(newIndex) {
    const response = await fetch("/api/guide");
    channelsData = await response.json();
    tuneToChannel(newIndex, true);
}

// =========================================
// SPLASH SCREEN & OVERLAY CONTROLS
// =========================================
function enterTV() {
    if (hasTunedIn) return;
    hasTunedIn = true;
    splashScreen.classList.add("hidden");
    player.muted = userMuted;
    updateMuteUI();
    player.play().catch(() => {
        tuneToChannel(currentIndex, true);
    });
}

function toggleGuide(forceState) {
    const show = typeof forceState === "boolean"
        ? forceState
        : guideOverlay.classList.contains("hidden");
    guideOverlay.classList.toggle("hidden", !show);
}

function updateMuteUI() {
    muteBtn.textContent = (player.muted || player.volume === 0) ? "🔇" : "🔊";
}

function toggleMute() {
    userMuted = !player.muted;
    player.muted = userMuted;
    updateMuteUI();
}

function toggleAspect() {
    player.classList.toggle("aspect-4-3");
    aspectBtn.classList.toggle("active-toggle");
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
    } else {
        document.exitFullscreen().catch(() => {});
    }
}

// =========================================
// BUTTON CLICK LISTENERS
// =========================================
document.getElementById("tune-in-btn").onclick = enterTV;
splashScreen.onclick = enterTV;

document.getElementById("prev-btn").onclick = () => fetchAndTune(currentIndex - 1);
document.getElementById("next-btn").onclick = () => fetchAndTune(currentIndex + 1);
document.getElementById("open-guide-btn").onclick = () => toggleGuide(true);
document.getElementById("close-guide-btn").onclick = () => toggleGuide(false);
muteBtn.onclick = toggleMute;
aspectBtn.onclick = toggleAspect;
document.getElementById("fullscreen-btn").onclick = toggleFullscreen;

volumeSlider.oninput = (e) => {
    player.volume = parseFloat(e.target.value);
    userMuted = player.volume === 0;
    player.muted = userMuted;
    updateMuteUI();
};

// Auto-advance to the next show when a clip finishes
player.onended = () => fetchAndTune(currentIndex);

// =========================================
// KEYBOARD SHORTCUTS
// =========================================
document.addEventListener("keydown", (e) => {
    if (!hasTunedIn) {
        enterTV();
        return;
    }

    const key = e.key.toLowerCase();

    if (e.key === "Enter") {
        e.preventDefault();
        toggleGuide();
    } else if (e.key === "Escape") {
        toggleGuide(false);
    } else if (e.key === "ArrowDown") {
        e.preventDefault();
        fetchAndTune(currentIndex - 1);
    } else if (e.key === "ArrowUp") {
        e.preventDefault();
        fetchAndTune(currentIndex + 1);
    } else if (key === "m") {
        toggleMute();
    } else if (key === "a") {
        toggleAspect();
    } else if (key === "f") {
        toggleFullscreen();
    } else if (/^[0-9]$/.test(e.key)) {
        const chNum = parseInt(e.key, 10);
        const targetIdx = channelsData.findIndex(c => Number(c.number) === chNum);
        if (targetIdx !== -1) {
            fetchAndTune(targetIdx);
        }
    }
});

// =========================================
// RETRO CLOCK (e.g., FRI, 12/25 2:07P)
// =========================================
function updateClock() {
    const now = new Date();
    const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const day = days[now.getDay()];
    const month = now.getMonth() + 1;
    const date = now.getDate();
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "P" : "A";
    hours = hours % 12 || 12;

    document.getElementById("clock").textContent = `${day}, ${month}/${date} ${hours}:${minutes}${ampm}`;
}

updateClock();
setInterval(updateClock, 1000);

fetchGuide();

