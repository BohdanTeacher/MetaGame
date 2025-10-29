document.addEventListener('DOMContentLoaded', () => {

    // =========================================================================
    // КОНФІГУРАЦІЯ ГРИ
    // =========================================================================
    const GRID_SIZE = 20;
    const INITIAL_SPEED = 200; // мс, менше - швидше
    const SPEED_INCREMENT = 0.95; // Множник для прискорення (0.95 = 5% швидше)

    // =========================================================================
    // КЛАС ДЛЯ КОМУНІКАЦІЇ З СЕРВЕРОМ (API)
    // Це заглушка, яка імітує асинхронні запити.
    // =========================================================================
    class GameAPI {
        constructor(baseURL) {
            this.baseURL = baseURL;
            this.authToken = "user-auth-token-example"; // Уявімо, що гравець залогінений
        }

        /**
         * Надсилає результат гри на сервер.
         * @param {object} data - Дані гри { score, level, questsCompleted }
         * @returns {Promise<object>} - Відповідь сервера.
         */
        async saveGameResult(data) {
            console.log("Відправка даних на сервер:", data);
            
            // Імітація запиту. У реальному проєкті тут буде fetch:
            // const response = await fetch(`${this.baseURL}/save-score`, {
            //     method: 'POST',
            //     headers: {
            //         'Content-Type': 'application/json',
            //         'Authorization': `Bearer ${this.authToken}`
            //     },
            //     body: JSON.stringify(data)
            // });
            // if (!response.ok) throw new Error("Помилка збереження даних");
            // return response.json();

            // Імітуємо затримку мережі
            return new Promise(resolve => {
                setTimeout(() => {
                    const response = { success: true, message: "Результат збережено!", expGained: data.score * 10 };
                    console.log("Відповідь сервера:", response);
                    resolve(response);
                }, 500);
            });
        }
    }


    // =========================================================================
    // КЛАС ЗМІЙКИ
    // =========================================================================
    class Snake {
        constructor() {
            this.body = [{ x: 10, y: 10 }]; // Початкова позиція
            this.direction = { x: 0, y: 0 };
            this.newSegments = 0;
        }

        update() {
            // Додаємо нові сегменти, якщо вони є
            if (this.newSegments > 0) {
                this.body.push({ ...this.body[this.body.length - 1] });
                this.newSegments--;
            }

            // Рухаємо тіло змійки
            for (let i = this.body.length - 2; i >= 0; i--) {
                this.body[i + 1] = { ...this.body[i] };
            }

            // Рухаємо голову
            this.body[0].x += this.direction.x;
            this.body[0].y += this.direction.y;
        }

        draw(gameBoard) {
            this.body.forEach(segment => {
                const snakeElement = document.createElement('div');
                snakeElement.style.gridRowStart = segment.y;
                snakeElement.style.gridColumnStart = segment.x;
                snakeElement.classList.add('snake-segment');
                gameBoard.appendChild(snakeElement);
            });
        }

        grow() {
            this.newSegments++;
        }

        onFood(foodPosition) {
            return this.body[0].x === foodPosition.x && this.body[0].y === foodPosition.y;
        }

        checkCollision() {
            const head = this.body[0];
            // Зіткнення зі стінами
            if (head.x < 1 || head.x > GRID_SIZE || head.y < 1 || head.y > GRID_SIZE) {
                return true;
            }
            // Зіткнення з власним хвостом
            for (let i = 1; i < this.body.length; i++) {
                if (head.x === this.body[i].x && head.y === this.body[i].y) {
                    return true;
                }
            }
            return false;
        }
    }

    // =========================================================================
    // КЛАС ЇЖІ
    // =========================================================================
    class Food {
        constructor(snakeBody) {
            this.position = this.getRandomPosition(snakeBody);
        }

        getRandomPosition(snakeBody) {
            let newPosition;
            while (newPosition == null || snakeBody.some(segment => segment.x === newPosition.x && segment.y === newPosition.y)) {
                newPosition = {
                    x: Math.floor(Math.random() * GRID_SIZE) + 1,
                    y: Math.floor(Math.random() * GRID_SIZE) + 1
                };
            }
            return newPosition;
        }

        draw(gameBoard) {
            const foodElement = document.createElement('div');
            foodElement.style.gridRowStart = this.position.y;
            foodElement.style.gridColumnStart = this.position.x;
            foodElement.classList.add('food');
            gameBoard.appendChild(foodElement);
        }
    }

    // =========================================================================
    // ГОЛОВНИЙ КЛАС ГРИ
    // =========================================================================
    class Game {
        constructor() {
            // Елементи DOM
            this.gameBoard = document.getElementById('game-board');
            this.scoreElement = document.getElementById('score');
            this.levelElement = document.getElementById('level');
            this.gameOverScreen = document.getElementById('game-over-screen');
            this.finalScoreElement = document.getElementById('final-score');
            this.restartButton = document.getElementById('restart-button');

            // Ігрові властивості
            this.api = new GameAPI('https://api.my-game-platform.com');
            this.resetGame();
            
            // Прив'язка обробників подій
            document.addEventListener('keydown', this.handleInput.bind(this));
            this.restartButton.addEventListener('click', () => this.start());
        }

        resetGame() {
            this.snake = new Snake();
            this.food = new Food(this.snake.body);
            this.score = 0;
            this.level = 1;
            this.gameSpeed = INITIAL_SPEED;
            this.lastRenderTime = 0;
            this.isGameOver = false;
            this.inputDirection = { x: 0, y: 0 };
        }

        start() {
            this.gameOverScreen.classList.add('hidden');
            this.resetGame();
            this.updateUI();
            window.requestAnimationFrame(this.gameLoop.bind(this));
        }
        
        gameLoop(currentTime) {
            if (this.isGameOver) return;

            window.requestAnimationFrame(this.gameLoop.bind(this));
            
            const secondsSinceLastRender = (currentTime - this.lastRenderTime) / 1000;
            if (secondsSinceLastRender < 1 / (1000 / this.gameSpeed)) return;
            
            this.lastRenderTime = currentTime;
            
            this.update();
            this.draw();
        }

        update() {
            this.snake.direction = this.inputDirection;
            this.snake.update();

            // Перевірка, чи з'їла змійка їжу
            if (this.snake.onFood(this.food.position)) {
                this.snake.grow();
                this.food = new Food(this.snake.body);
                this.score++;
                
                // Логіка для квестів та рівнів
                if (this.score % 5 === 0) {
                    this.level++;
                    this.gameSpeed *= SPEED_INCREMENT;
                }
            }

            // Перевірка на зіткнення
            if (this.snake.checkCollision()) {
                this.endGame();
            }

            this.updateUI();
        }

        draw() {
            this.gameBoard.innerHTML = ''; // Очищуємо поле
            this.snake.draw(this.gameBoard);
            this.food.draw(this.gameBoard);
        }

        updateUI() {
            // Використовуємо textContent для захисту від XSS-вразливостей
            this.scoreElement.textContent = this.score;
            this.levelElement.textContent = this.level;
        }

        async endGame() {
            this.isGameOver = true;
            this.finalScoreElement.textContent = this.score;
            this.gameOverScreen.classList.remove('hidden');

            // Надсилаємо дані на сервер
            const gameData = {
                score: this.score,
                level: this.level,
                // Тут можна додати дані про виконані квести
                questsCompleted: ['ate_10_apples'] 
            };
            
            try {
                const result = await this.api.saveGameResult(gameData);
                console.log(`Отримано ${result.expGained} досвіду!`);
            } catch (error) {
                console.error("Не вдалося зберегти результат:", error);
                // Тут можна показати повідомлення гравцю
            }
        }

        handleInput(e) {
            // Забороняємо змійці рухатись у зворотному напрямку
            switch (e.key) {
                case 'ArrowUp':
                    if (this.snake.direction.y !== 0) break;
                    this.inputDirection = { x: 0, y: -1 };
                    break;
                case 'ArrowDown':
                    if (this.snake.direction.y !== 0) break;
                    this.inputDirection = { x: 0, y: 1 };
                    break;
                case 'ArrowLeft':
                    if (this.snake.direction.x !== 0) break;
                    this.inputDirection = { x: -1, y: 0 };
                    break;
                case 'ArrowRight':
                    if (this.snake.direction.x !== 0) break;
                    this.inputDirection = { x: 1, y: 0 };
                    break;
            }
        }
    }

    // Запускаємо гру
    const game = new Game();
    game.start();
});