// DATA GAMBAR
const images = [
    { name: "Pemandangan", url: "https://picsum.photos/seed/nature101/600/600" },
    { name: "Hewan", url: "https://picsum.photos/seed/animal202/600/600" },
    { name: "Pantai", url: "https://picsum.photos/seed/beach303/600/600" },
    { name: "Pegunungan", url: "https://picsum.photos/seed/mountain404/600/600" },
    { name: "Bunga", url: "https://picsum.photos/seed/flower505/600/600" },
    { name: "Kucing", url: "https://picsum.photos/seed/cat606/600/600" },
    { name: "Hutan", url: "https://picsum.photos/seed/forest707/600/600" },
    { name: "Kota", url: "https://picsum.photos/seed/city808/600/600" },
    { name: "Burung", url: "https://picsum.photos/seed/bird909/600/600" },
    { name: "Air Terjun", url: "https://picsum.photos/seed/waterfall010/600/600" }
];

// PENGATURAN LEVEL
const levels = [
    { name: "Level 1", size: 3, pieces: 9 },
    { name: "Level 2", size: 4, pieces: 16 },
    { name: "Level 3", size: 5, pieces: 25 },
    { name: "Level 4", size: 6, pieces: 36 }
];

// VARIABEL GAME
let selectedImage = 0;
let currentLevel = 0;
let puzzlePieces = [];
let firstSelected = null;
let moves = 0;
let seconds = 0;
let timerInterval = null;
let gameStarted = false;
let gameFinished = false;

// PROGRES PERMAINAN
function loadProgress() {
    try {
        const saved = JSON.parse(
            localStorage.getItem("puzzleEducationProgress")
        );

        if (Array.isArray(saved) && saved.length === 10) {
            return saved.map(item => ({
                unlocked: Math.min(5, Math.max(1, Number(item.unlocked) || 1)),
                scores: Array.isArray(item.scores)
                    ? levels.map((_, i) => Math.max(0, Number(item.scores[i]) || 0))
                    : [0, 0, 0, 0]
            }));
        }
    } catch (error) {
        console.log("Progres belum tersedia.");
    }

    return images.map(() => ({
        unlocked: 1,
        scores: [0, 0, 0, 0]
    }));
}

let progress = loadProgress();

function saveProgress() {
    localStorage.setItem(
        "puzzleEducationProgress",
        JSON.stringify(progress)
    );
}

function updateHomeStats() {
    let completed = 0;
    let total = 0;

    progress.forEach(item => {
        completed += item.unlocked - 1;
        total += item.scores.reduce((sum, score) => sum + score, 0);
    });

    document.getElementById("completedCount").textContent = completed;
    document.getElementById("totalScore").textContent = total;
}

// PINDAH HALAMAN
function showPage(id) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.getElementById(id).classList.add("active");

    clearInterval(timerInterval);
    timerInterval = null;
}

function showInstructions() {
    showPage("instructions");
}

function showGallery() {
    showPage("gallery");
    createGallery();
}

// MEMBUAT PILIHAN GAMBAR
function createGallery() {
    const gallery = document.getElementById("galleryList");
    gallery.innerHTML = "";

    images.forEach((image, index) => {
        const card = document.createElement("div");
        card.className = "image-card";

        const img = document.createElement("img");
        img.src = image.url;
        img.alt = image.name;

        const title = document.createElement("h3");
        title.textContent = image.name;

        const status = document.createElement("p");
        status.textContent =
            `Level terbuka: ${progress[index].unlocked} / 4`;

        card.append(img, title, status);
        card.onclick = () => selectImage(index);

        gallery.appendChild(card);
    });
}

// PILIH GAMBAR
function selectImage(index) {
    selectedImage = index;
    showLevels();
}

// MEMBUAT PILIHAN LEVEL
function showLevels() {
    showPage("levels");

    document.getElementById("selectedImageTitle").textContent =
        images[selectedImage].name;

    const list = document.getElementById("levelList");
    list.innerHTML = "";

    levels.forEach((level, index) => {
        const unlocked = index < progress[selectedImage].unlocked;

        const card = document.createElement("div");
        card.className = "level-card" + (unlocked ? "" : " locked");

        const title = document.createElement("h3");
        title.textContent = level.name;

        const pieces = document.createElement("p");
        pieces.textContent = `${level.pieces} potongan`;

        const button = document.createElement("button");
        button.textContent = unlocked ? "Mainkan" : "🔒 Terkunci";
        button.disabled = !unlocked;
        button.onclick = () => startGame(index);

        card.append(title, pieces, button);
        list.appendChild(card);
    });
}

function backToLevels() {
    showLevels();
}

// MEMULAI PERMAINAN
function startGame(levelIndex) {
    currentLevel = levelIndex;
    moves = 0;
    seconds = 0;
    firstSelected = null;
    gameStarted = true;
    gameFinished = false;

    clearInterval(timerInterval);

    document.getElementById("moves").textContent = moves;
    document.getElementById("score").textContent = 0;
    document.getElementById("timer").textContent = "00:00";

    document.getElementById("gameTitle").textContent =
        `${images[selectedImage].name} - ${levels[currentLevel].name}`;

    document.getElementById("referenceImage").src =
        images[selectedImage].url;

    document.getElementById("feedback").textContent =
        "Pilih dua potongan untuk menukar posisinya.";

    showPage("game");

    createPuzzle();
    startTimer();
}

// MEMBUAT PUZZLE
function createPuzzle() {
    const board = document.getElementById("puzzleBoard");
    const size = levels[currentLevel].size;

    board.innerHTML = "";
    board.style.gridTemplateColumns = `repeat(${size}, 1fr)`;

    // Urutan potongan diacak
    puzzlePieces = Array.from(
        { length: size * size },
        (_, index) => index
    );

    // Fisher-Yates shuffle
    do {
        for (let i = puzzlePieces.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [puzzlePieces[i], puzzlePieces[j]] =
                [puzzlePieces[j], puzzlePieces[i]];
        }
    } while (puzzlePieces.every((piece, index) => piece === index));

    puzzlePieces.forEach((correctIndex, position) => {
        const piece = document.createElement("div");

        piece.className = "puzzle-piece";
        piece.dataset.position = position;

        piece.style.backgroundImage =
            `url("${images[selectedImage].url}")`;

        piece.style.backgroundSize =
            `${size * 100}% ${size * 100}%`;

        const x = correctIndex % size;
        const y = Math.floor(correctIndex / size);

        const posX = size === 1 ? 0 : (x / (size - 1)) * 100;
        const posY = size === 1 ? 0 : (y / (size - 1)) * 100;

        piece.style.backgroundPosition =
            `${posX}% ${posY}%`;

        piece.onclick = () => selectPiece(position);

        board.appendChild(piece);
    });
}

// MEMILIH DAN MENUKAR POTONGAN
function selectPiece(position) {
    if (!gameStarted || gameFinished) return;

    const pieces = document.querySelectorAll(".puzzle-piece");

    if (firstSelected === null) {
        firstSelected = position;
        pieces[position].classList.add("selected");
        document.getElementById("feedback").textContent =
            "Sekarang pilih potongan kedua.";
        return;
    }

    if (firstSelected === position) {
        pieces[position].classList.remove("selected");
        firstSelected = null;
        return;
    }

    // Tukar posisi dua potongan
    const first = firstSelected;
    const second = position;

    [puzzlePieces[first], puzzlePieces[second]] =
        [puzzlePieces[second], puzzlePieces[first]];

    moves++;
    firstSelected = null;

    renderPuzzle();

    document.getElementById("moves").textContent = moves;

    const correct = puzzlePieces.filter(
        (piece, index) => piece === index
    ).length;

    if (correct === puzzlePieces.length) {
        document.getElementById("feedback").textContent =
            "Benar! Semua potongan sudah berada di posisi yang tepat!";
        finishGame();
    } else {
        document.getElementById("feedback").textContent =
            `${correct} dari ${puzzlePieces.length} potongan sudah benar.`;
    }
}

// MEMPERBARUI TAMPILAN PUZZLE
function renderPuzzle() {
    const board = document.getElementById("puzzleBoard");
    const size = levels[currentLevel].size;

    board.innerHTML = "";

    puzzlePieces.forEach((correctIndex, position) => {
        const piece = document.createElement("div");

        piece.className = "puzzle-piece";
        piece.style.backgroundImage =
            `url("${images[selectedImage].url}")`;

        piece.style.backgroundSize =
            `${size * 100}% ${size * 100}%`;

        const x = correctIndex % size;
        const y = Math.floor(correctIndex / size);

        piece.style.backgroundPosition =
            `${(x / (size - 1)) * 100}% ${(y / (size - 1)) * 100}%`;

        piece.onclick = () => selectPiece(position);

        board.appendChild(piece);
    });
}

// TIMER
function startTimer() {
    timerInterval = setInterval(() => {
        seconds++;

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        document.getElementById("timer").textContent =
            `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
    }, 1000);
}

// MENGHITUNG SKOR DAN HASIL
function finishGame() {
    gameStarted = false;
    gameFinished = true;

    clearInterval(timerInterval);

    const score = Math.max(
        100,
        1000 - (moves * 5) - (seconds * 2)
    );

    const oldScore = progress[selectedImage].scores[currentLevel];

    progress[selectedImage].scores[currentLevel] =
        Math.max(oldScore, score);

    if (progress[selectedImage].unlocked < currentLevel + 2) {
        progress[selectedImage].unlocked = currentLevel + 2;
    }

    saveProgress();
    updateHomeStats();

    document.getElementById("resultLevel").textContent =
        levels[currentLevel].name;

    document.getElementById("resultTime").textContent =
        document.getElementById("timer").textContent;

    document.getElementById("resultMoves").textContent = moves;
    document.getElementById("resultScore").textContent = score;

    const nextButton = document.getElementById("nextButton");

    if (currentLevel === 3) {
        nextButton.textContent = "Kembali ke Pilihan Gambar";
    } else {
        nextButton.textContent = "Level Berikutnya";
    }

    showPage("result");
}

// LEVEL BERIKUTNYA
function nextLevel() {
    if (currentLevel < 3) {
        startGame(currentLevel + 1);
        return;
    }

    const allCompleted = progress.every(
        item => item.unlocked === 5
    );

    if (allCompleted) {
        const total = progress.reduce(
            (sum, item) =>
                sum + item.scores.reduce((a, b) => a + b, 0),
            0
        );

        document.getElementById("finalScore").textContent = total;
        showPage("victory");
    } else {
        showGallery();
    }
}

// MENGULANG PERMAINAN
function restartGame() {
    startGame(currentLevel);
}

// RESET PROGRES
function resetProgress() {
    if (confirm("Apakah kamu yakin ingin menghapus semua progres?")) {
        progress = images.map(() => ({
            unlocked: 1,
            scores: [0, 0, 0, 0]
        }));

        saveProgress();
        updateHomeStats();
        showGallery();
    }
}

// SAAT WEBSITE DIBUKA
updateHomeStats(); 