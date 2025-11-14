console.log("roulette.js 로드됨 ✅ (v2.0 검증된 로직 적용)");

// --- DOM 요소 가져오기 ---
const spinBtn = document.getElementById('spin-btn');
const canvas = document.getElementById('roulette-canvas');
const ctx = canvas.getContext('2d');
const gameContainer = document.getElementById('game-container');

// --- 설정: 이 부분을 수정하여 룰렛 항목을 변경하세요 ---
const options = ["🍎 사과", "🍌 바나나"];
const colors = ["#FF6B6B", "#FAD02E"]; // 빨간색, 노란색
// ----------------------------------------------------

const arcSize = (2 * Math.PI) / options.length;
let currentAngle = 0; // 룰렛의 현재 회전 각도

/**
 * 룰렛 판을 그리는 함수
 */
function drawRoulette() {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = canvas.width / 2 - 10;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(currentAngle); // 현재 각도만큼 룰렛 전체를 회전
    ctx.translate(-centerX, -centerY);

    for (let i = 0; i < options.length; i++) {
        const startAngle = i * arcSize;
        const endAngle = (i + 1) * arcSize;

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();

        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();

        // 텍스트 그리기
        ctx.save();
        ctx.fillStyle = 'black';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        const textAngle = startAngle + arcSize / 2;
        ctx.translate(centerX + Math.cos(textAngle) * (radius / 1.5), centerY + Math.sin(textAngle) * (radius / 1.5));
        ctx.rotate(textAngle + Math.PI / 2);
        ctx.fillText(options[i], 0, 0);
        ctx.restore();
    }
    ctx.restore();
}

/**
 * 룰렛을 돌리는 메인 함수
 */
function spinRoulette() {
    if (spinBtn.disabled) return;
    spinBtn.disabled = true;

    // --- 1. 서버에 보낼 옵션 준비 ---
    const params = new URLSearchParams();
    options.forEach(opt => params.append('option', opt));
    const contextPath = gameContainer.dataset.contextPath;

    // --- 2. 서버에 결과 요청 ---
    fetch(`${contextPath}/roulette?${params.toString()}`)
        .then(response => {
            if (!response.ok) throw new Error('서버와 통신에 실패했습니다.');
            return response.json();
        })
        .then(data => {
            // --- 3. 서버로부터 받은 결과로 애니메이션 실행 ---
            const winner = data.winner;
            const winnerIndex = options.indexOf(winner);

            console.log(`서버 결과: ${winner} (인덱스: ${winnerIndex})`);

            if (winnerIndex === -1) {
                throw new Error('서버로부터 유효하지 않은 결과를 받았습니다.');
            }

            // [목표 각도 계산]
            const pieceCenterAngle = (winnerIndex * arcSize) + (arcSize / 2);
            const pointerAngle = 1.5 * Math.PI; // 포인터는 270도(윗 방향)에 위치
            const targetRotation = pointerAngle - pieceCenterAngle;
            
            // 자연스러운 회전을 위해 최소 10바퀴 이상 추가 회전
            const totalRotation = (10 * 2 * Math.PI) + targetRotation;

            // [애니메이션 실행]
            let startTimestamp = null;
            const duration = 5000; // 5초

            function animate(timestamp) {
                if (!startTimestamp) startTimestamp = timestamp;
                const progress = timestamp - startTimestamp;
                
                const easeOut = 1 - Math.pow(1 - (progress / duration), 4);
                currentAngle = totalRotation * easeOut;

                drawRoulette();

                if (progress < duration) {
                    requestAnimationFrame(animate);
                } else {
                    // --- 4. 애니메이션 종료 후 최종 처리 ---
                    currentAngle = totalRotation; // 정확한 위치 보정
                    drawRoulette();
                    setTimeout(() => {
                        alert(`🎉 결과: ${winner} 🎉`);
                        spinBtn.disabled = false;
                    }, 100);
                }
            }
            requestAnimationFrame(animate);
        })
        .catch(error => {
            console.error('Error:', error);
            alert(error.message);
            spinBtn.disabled = false; // 에러 발생 시 버튼 다시 활성화
        });
}

// --- 이벤트 리스너 및 초기화 ---
spinBtn.addEventListener('click', spinRoulette);
drawRoulette(); // 초기 룰렛 그리기
