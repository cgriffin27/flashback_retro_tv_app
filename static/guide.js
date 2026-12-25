let channelsData = [];
let currentIndex = 0;

const player = document.getElementById("tv-player");
const osd = document.getElementById("channel-osd");
const nowTitle = document.getElementById("now-title");
const upNextTitle = document.getElementById("up-next-title");
const guideList = document.getElementById("guide-list");

async function fetchGuide() {
    const response = await fetch("/api/guide");
    channelsData = await response.json();
    renderGuide();
    tuneToChannel(currentIndex);
}

function tuneToChannel(index) {
    if (!channelsData.length) return;
    currentIndex = (index + channelsData.length) % channelsData.length;
    const ch = channelsData[currentIndex];
    const show = ch.now_playing;

    osd.textContent = `CH ${ch.number} - ${ch.name}`;
    nowTitle.textContent = show.title;
    upNextTitle.textContent = `Up Next: ${show.up_next}`;

    player.src = show.url;
    player.onloadedmetadata = () => {
        player.currentTime = show.offset;
        player.play().catch(() => {});
    };

    renderGuide();
}

function renderGuide() {
    guideList.innerHTML = "";
    channelsData.forEach((ch, idx) => {
        const row = document.createElement("div");
        row.className = "guide-row" + (idx === currentIndex ? " active" : "");
        row.innerHTML = `
            <div class="ch-badge">CH ${ch.number}<br>${ch.name}</div>
            <div class="ch-show">
                <div><strong>ON NOW:</strong> ${ch.now_playing.title}</div>
                <div class="ch-next">UP NEXT: ${ch.now_playing.up_next}</div>
            </div>
        `;
        row.onclick = () => fetchAndTune(idx);
        guideList.appendChild(row);
    });
}

async function fetchAndTune(newIndex) {
    const response = await fetch("/api/guide");
    channelsData = await response.json();
    tuneToChannel(newIndex);
}

document.getElementById("prev-btn").onclick = () => fetchAndTune(currentIndex - 1);
document.getElementById("next-btn").onclick = () => fetchAndTune(currentIndex + 1);

// Auto-advance to the next show when a clip finishes
player.onended = () => fetchAndTune(currentIndex);

// Update the retro guide clock
setInterval(() => {
    const now = new Date();
    document.getElementById("clock").textContent = now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
}, 1000);

fetchGuide();
