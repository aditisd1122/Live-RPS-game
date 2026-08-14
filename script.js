import {
    FilesetResolver,
    GestureRecognizer
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest";


const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const gestureText = document.getElementById("gesture");
const resultText = document.getElementById("result");
const countdownText = document.getElementById("countdown");
const cameraStatus = document.getElementById("cameraStatus");

const playBtn = document.getElementById("playBtn");
const autoBtn = document.getElementById("autoBtn");
const resetBtn = document.getElementById("resetBtn");


let recognizer;

let currentGesture = null;

let playerScore = 0;
let computerScore = 0;
let drawScore = 0;

let autoMode = false;
let autoBusy = false;


const MODEL_URL =
"https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";


/* START CAMERA */

async function startCamera() {

    try {

        const vision =
            await FilesetResolver.forVisionTasks(
                "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
            );


        recognizer =
            await GestureRecognizer.createFromOptions(
                vision,
                {
                    baseOptions: {
                        modelAssetPath: MODEL_URL
                    },

                    runningMode: "VIDEO",

                    numHands: 1
                }
            );


        const stream =
            await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: false
            });


        video.srcObject = stream;

        cameraStatus.textContent = "ON";

        video.addEventListener(
            "loadeddata",
            detectHand
        );

    }

    catch (error) {

        console.error(error);

        cameraStatus.textContent = "ERROR";

        resultText.textContent =
            "❌ Please allow camera permission.";

    }
}


/* DETECT HAND */

async function detectHand() {

    if (!recognizer) {

        requestAnimationFrame(detectHand);

        return;
    }


    if (video.readyState < 2) {

        requestAnimationFrame(detectHand);

        return;
    }


    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;


    const result =
        recognizer.recognizeForVideo(
            video,
            performance.now()
        );


    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );


    if (result.landmarks.length > 0) {

        drawHand(result.landmarks[0]);


        if (
            result.gestures &&
            result.gestures.length > 0
        ) {

            const gesture =
                result.gestures[0][0];


            if (gesture) {

                const name =
                    gesture.categoryName;


                if (name === "Closed_Fist") {

                    currentGesture = "Rock";

                    gestureText.textContent =
                        "🪨 Rock";

                }

                else if (name === "Open_Palm") {

                    currentGesture = "Paper";

                    gestureText.textContent =
                        "✋ Paper";

                }

                else if (name === "Victory") {

                    currentGesture = "Scissors";

                    gestureText.textContent =
                        "✌️ Scissors";

                }

                else {

                    currentGesture = null;

                    gestureText.textContent =
                        "Show Rock / Paper / Scissors";
                }
            }
        }

    }

    else {

        currentGesture = null;

        gestureText.textContent =
            "No hand detected";
    }


    requestAnimationFrame(detectHand);
}


/* DRAW HAND */

function drawHand(points) {

    const lines = [

        [0,1], [1,2], [2,3], [3,4],

        [0,5], [5,6], [6,7], [7,8],

        [0,9], [9,10], [10,11], [11,12],

        [0,13], [13,14], [14,15], [15,16],

        [0,17], [17,18], [18,19], [19,20],

        [5,9],
        [9,13],
        [13,17]

    ];


    ctx.strokeStyle = "white";
    ctx.lineWidth = 3;


    lines.forEach(function(line) {

        const a = line[0];
        const b = line[1];


        ctx.beginPath();


        ctx.moveTo(
            points[a].x * canvas.width,
            points[a].y * canvas.height
        );


        ctx.lineTo(
            points[b].x * canvas.width,
            points[b].y * canvas.height
        );


        ctx.stroke();

    });


    points.forEach(function(point) {

        ctx.beginPath();


        ctx.arc(
            point.x * canvas.width,
            point.y * canvas.height,
            5,
            0,
            Math.PI * 2
        );


        ctx.fillStyle = "white";

        ctx.fill();

    });

}


/* PLAY GAME */

function playGame() {

    if (!currentGesture) {

        resultText.textContent =
            "✋ Show your hand first!";

        return;

    }


    const choices = [
        "Rock",
        "Paper",
        "Scissors"
    ];


    const computer =
        choices[
            Math.floor(
                Math.random() * 3
            )
        ];


    let result;


    if (currentGesture === computer) {

        result = "🤝 Draw!";

        drawScore++;

    }

    else if (

        (currentGesture === "Rock" &&
         computer === "Scissors")

        ||

        (currentGesture === "Paper" &&
         computer === "Rock")

        ||

        (currentGesture === "Scissors" &&
         computer === "Paper")

    ) {

        result = "🎉 You Win!";

        playerScore++;

    }

    else {

        result = "🤖 Computer Wins!";

        computerScore++;

    }


    resultText.innerHTML =
        currentGesture +
        " 🆚 " +
        computer +
        "<br>" +
        result;


    updateScore();

}


/* UPDATE SCORE */

function updateScore() {

    document.getElementById("playerScore")
        .textContent = playerScore;

    document.getElementById("drawScore")
        .textContent = drawScore;

    document.getElementById("computerScore")
        .textContent = computerScore;

}


/* MANUAL PLAY */

playBtn.addEventListener(
    "click",
    function() {

        playGame();

    }
);


/* AUTO MODE */

autoBtn.addEventListener(
    "click",
    function() {

        autoMode = !autoMode;


        if (autoMode) {

            autoBtn.textContent =
                "🤖 Auto: ON";

            autoBtn.classList.add("active");

            resultText.textContent =
                "🤖 Auto mode started!";

            autoRound();

        }

        else {

            autoBtn.textContent =
                "🤖 Auto: OFF";

            autoBtn.classList.remove("active");

            resultText.textContent =
                "Auto mode stopped.";

            countdownText.textContent =
                "Ready?";

        }

    }
);


/* AUTO ROUND */

async function autoRound() {

    if (!autoMode) {

        return;

    }


    if (autoBusy) {

        return;

    }


    if (!currentGesture) {

        countdownText.textContent =
            "✋ Show your hand";

        setTimeout(
            autoRound,
            500
        );

        return;

    }


    autoBusy = true;


    countdownText.textContent = "3";

    await wait(1000);


    if (!autoMode) {

        autoBusy = false;

        return;

    }


    countdownText.textContent = "2";

    await wait(1000);


    if (!autoMode) {

        autoBusy = false;

        return;

    }


    countdownText.textContent = "1";

    await wait(1000);


    if (!autoMode) {

        autoBusy = false;

        return;

    }


    countdownText.textContent =
        "SHOOT!";


    playGame();


    await wait(1500);


    countdownText.textContent =
        "Next Round";


    autoBusy = false;


    if (autoMode) {

        setTimeout(
            autoRound,
            500
        );

    }

}


/* RESET */

resetBtn.addEventListener(
    "click",
    function() {

        playerScore = 0;

        computerScore = 0;

        drawScore = 0;


        updateScore();


        resultText.textContent =
            "Show your hand to the camera";


        countdownText.textContent =
            "Ready?";


        autoMode = false;

        autoBusy = false;


        autoBtn.textContent =
            "🤖 Auto: OFF";

        autoBtn.classList.remove(
            "active"
        );

    }
);


/* WAIT FUNCTION */

function wait(ms) {

    return new Promise(
        function(resolve) {

            setTimeout(
                resolve,
                ms
            );

        }
    );

}


/* START */

startCamera();