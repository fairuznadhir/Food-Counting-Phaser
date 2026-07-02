// src/scenes/GameScene.js
import Phaser from 'phaser';
import { layoutSize } from './global_variable'; 

class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        this.piringKiri = null;
        this.piringKanan = null;
        this.lockTimer = 0;
        this.hasilAngka = null;
        this.numberHintTimer = null;
        this.particleManager = null;
        this.particleEmitter = null;
        this.isInteractionLocked = false;
        this.cooldownTime = 300;
        this.isQuestionReady = false;
        this.questionProtectionTime = 2000;
        this.isProcessingFruitClick = false;
        this.isPopupActive = false;
        this.isAnimationPlaying = false;
        this.score = 0;
        this.questionCount = 0;
        this.maxQuestions = 5;
        this.attemptsLeft = 3;
        this.jumlahBuah1 = 0;
        this.jumlahBuah2 = 0;

        this.X_POSITION = {};
        this.Y_POSITION = {};
    }

    preload() {
        this.load.image('background', 'assets/background.png');
        this.load.image('piring', 'assets/piring.png');
        this.load.image('buah_1', 'assets/buah_1.png');
        this.load.image('buah_2', 'assets/buah_2.png');
        for (let i = 1; i <= 10; i++) {
            this.load.image(`angka_${i}`, `assets/angka_${i}.png`);
        }
        this.load.audio('suara_piring', 'assets/suara_piring.mp3');
        this.load.audio('suara_benar', 'assets/suara_benar.mp3');
        this.load.audio('suara_salah', 'assets/suara_salah.mp3');
        this.load.image('bintang_penuh', 'assets/bintang_penuh.png');
        this.load.image('bintang_kosong', 'assets/bintang_kosong.png');
    }

    create() {
        this.X_POSITION = {
            'LEFT': 0,
            'CENTER': this.game.config.width / 2,
            'RIGHT': this.game.config.width,
        };
        this.Y_POSITION = {
            'TOP': 0,
            'CENTER': this.game.config.height / 2,
            'BOTTOM': this.game.config.height,
        };

        this.scaleRatio = Math.min(
            this.game.config.width / layoutSize.w,
            this.game.config.height / layoutSize.h
        );

        this.piringJarak = 300 * this.scaleRatio; 
        this.piringScale = 2.5 * this.scaleRatio; 

        this.suaraPiring = this.sound.add('suara_piring');
        this.suaraPiring.setVolume(0.5);
        this.suaraBenar = this.sound.add('suara_benar');
        this.suaraSalah = this.sound.add('suara_salah');

        this.buahGroup = this.add.group();
        this.answerAreaGroup = this.add.group();
        this.feedbackContainer = null;
        this.progressContainer = null;

        this.score = 0;
        this.questionCount = 0;

        // Background
        const background = this.add.image(
            this.X_POSITION.CENTER,
            this.Y_POSITION.CENTER,
            'background'
        );
        background.displayWidth = this.game.config.width;
        background.displayHeight = this.game.config.height;
        background.setDepth(-1);


        this.isIntroAnimationComplete = false;
        this.tweens.add({
            targets: background,
            alpha: { from: 0, to: 1 }, 
            duration: 2000,
            ease: 'Power2',
            onComplete: () => {
                this.isIntroAnimationComplete = true;
                this.startGame();
            }
        });

        this.scoreText = this.add.text(
            30 * this.scaleRatio,
            30 * this.scaleRatio,
            'Skor: 0',
            {
                font: `bold ${32 * this.scaleRatio}px Arial`,
                fill: '#FFFFFF',
                stroke: '#000000',
                strokeThickness: 6 * this.scaleRatio
            }
        );
        this.scoreText.setDepth(10);

        this.questionText = this.add.text(
            30 * this.scaleRatio,
            80 * this.scaleRatio,
            'Soal: 1/5',
            {
                font: `bold ${32 * this.scaleRatio}px Arial`,
                fill: '#FFFFFF',
                stroke: '#000000',
                strokeThickness: 6 * this.scaleRatio
            }
        );
        this.questionText.setDepth(10);

        this.updateProgressBar();
    }

    lockInteraction(customTime = null) {
        this.isInteractionLocked = true;
        const lockTime = customTime || this.cooldownTime;
        this.time.delayedCall(lockTime, () => {
            this.isInteractionLocked = false;
        });
    }

    lockQuestionInteraction() {
        this.isQuestionReady = false;
        this.time.delayedCall(this.questionProtectionTime, () => {
            this.isQuestionReady = true;
        });
    }

    update() {
        if (this.isInteractionLocked) {
            this.lockTimer = this.lockTimer || 0;
            this.lockTimer += this.game.loop.delta;
            if (this.lockTimer > 3000) {
                this.isInteractionLocked = false;
                this.lockTimer = 0;
            }
        } else {
            this.lockTimer = 0;
        }
    }

    startGame() {
        if (!this.isIntroAnimationComplete) return;
        this.isAnimationPlaying = true;

        this.piringKiri = this.add.image(
            this.X_POSITION.LEFT - 200 * this.scaleRatio, 
            this.Y_POSITION.CENTER,
            'piring'
        );
        this.piringKanan = this.add.image(
            this.X_POSITION.RIGHT + 200 * this.scaleRatio, 
            this.Y_POSITION.CENTER,
            'piring'
        );
        this.piringKiri.setScale(this.piringScale);
        this.piringKanan.setScale(this.piringScale);
        this.suaraPiring.play();

        this.tweens.add({
            targets: this.piringKiri,
            x: this.X_POSITION.CENTER - this.piringJarak,
            rotation: Math.PI * 2,
            duration: 2000,
            ease: 'Power2',
            onComplete: () => {
                this.tambahkanMakanan();
                this.isAnimationPlaying = false;
            }
        });

        this.tweens.add({
            targets: this.piringKanan,
            x: this.X_POSITION.CENTER + this.piringJarak,
            rotation: Math.PI * 2,
            duration: 2000,
            ease: 'Power2'
        });
    }

    tambahkanMakanan() {
        this.lockQuestionInteraction();
        if (this.isAnimationPlaying) {
            this.time.delayedCall(500, this.tambahkanMakanan, [], this);
            return;
        }
        this.lockInteraction();

        this.buahGroup.getChildren().forEach(buah => {
            if (buah.marker) {
                buah.marker.destroy();
                buah.marker = null;
            }
            buah.counted = false;
        });
        this.buahGroup.clear(true, true);

        this.questionCount++;
        this.attemptsLeft = 3;
        
        this.updateProgressBar(); 

        if (this.questionCount <= this.maxQuestions) {
            this.questionText.setText(`Soal: ${this.questionCount}/${this.maxQuestions}`);
        }
        var totalMakanan = Phaser.Math.Between(2, 10);
        this.jumlahBuah1 = Phaser.Math.Between(1, totalMakanan - 1);
        this.jumlahBuah2 = totalMakanan - this.jumlahBuah1;
        
        const tempatkanBuah = (jumlahBuah, piringX, piringY, jenisBuah, isPiringKiri) => {
            const radiusPiring = 100 * this.scaleRatio; 
            const sudutAwal = Phaser.Math.DegToRad(-90);
            for (let i = 0; i < jumlahBuah; i++) {
                const sudut = sudutAwal + (i / jumlahBuah) * Phaser.Math.PI2;
                const x = piringX + Math.cos(sudut) * radiusPiring;
                const y = piringY + Math.sin(sudut) * radiusPiring;
                const buah = this.add.image(x, y, jenisBuah);
                buah.setScale(0.5 * this.scaleRatio);
                buah.setInteractive({ useHandCursor: true });
                this.buahGroup.add(buah);
                buah.counted = false;
                buah.marker = null;
                buah.scene = this;
                buah.on('pointerdown', () => {
                    this.handleBuahClick(buah);
                });
            }
            if (isPiringKiri) {
                if (this.angkaKiri) {
                    this.angkaKiri.destroy();
                }
                this.angkaKiri = this.add.image(piringX, piringY - 330 * this.scaleRatio, 'angka_' + jumlahBuah);
                this.angkaKiri.setScale(1 * this.scaleRatio);
                this.angkaKiri.setTint("#FFFF00");
            } else {
                if (this.angkaKanan) {
                    this.angkaKanan.destroy();
                }
                this.angkaKanan = this.add.image(piringX, piringY - 330 * this.scaleRatio, 'angka_' + jumlahBuah);
                this.angkaKanan.setScale(1 * this.scaleRatio);
                this.angkaKanan.setTint("#FFFF00")
            }
        };
        tempatkanBuah(this.jumlahBuah1, this.X_POSITION.CENTER - this.piringJarak, this.Y_POSITION.CENTER, 'buah_1', true);
        tempatkanBuah(this.jumlahBuah2, this.X_POSITION.CENTER + this.piringJarak, this.Y_POSITION.CENTER, 'buah_2', false);
        this.createAnswerArea();
        this.showNumberHint();
    }

    handleBuahClick(buah) {
        if (this.isInteractionLocked || this.isProcessingFruitClick || !this.isQuestionReady) {
            return;
        }

        this.isProcessingFruitClick = true;
        this.lockInteraction();
        if (!buah.counted) {
            if (buah.marker) {
                buah.marker.destroy();
            }
            buah.marker = this.add.circle(buah.x, buah.y, 35 * this.scaleRatio, 0x00ff00, 0.5);
            buah.counted = true;
            buah.setDepth(6);
            buah.marker.setDepth(5);
        } else {
            if (buah.marker) {
                buah.marker.destroy();
                buah.marker = null;
            }
            buah.counted = false;
            buah.setDepth(0);
        }

        this.time.delayedCall(200, () => {
            this.isProcessingFruitClick = false;
        });
    }

    shutdown() {
    }

    showCompletionFeedback() {
        if (this.feedbackContainer || this.isInteractionLocked) {
            return;
        }

        if (this.progressContainer) {
            this.progressContainer.destroy();
            this.progressContainer = null;
        }

        this.lockInteraction();

        this.feedbackContainer = this.add.container(this.X_POSITION.CENTER, this.Y_POSITION.CENTER);

        var feedbackBg = this.add.rectangle(0, 0, this.game.config.width, this.game.config.height, 0x000000);
        feedbackBg.setAlpha(0.8);
        feedbackBg.setInteractive();
        this.feedbackContainer.add(feedbackBg);

        var feedbackPanel = this.add.rectangle(0, 0, 800 * this.scaleRatio, 400 * this.scaleRatio, 0x4CAF50);
        feedbackPanel.setStrokeStyle(8 * this.scaleRatio, 0xFFFFFF);
        this.feedbackContainer.add(feedbackPanel);
        
        var congratsText = this.add.text(0, -200 * this.scaleRatio, "LEVEL SELESAI!", {
            font: `bold ${64 * this.scaleRatio}px Arial`,
            fill: "#FFFFFF"
        });
        congratsText.setOrigin(0.5);
        this.feedbackContainer.add(congratsText);
        
        var scoreResultText = this.add.text(0, -130 * this.scaleRatio, "Poin: " + this.score + "/5", {
            font: `bold ${48 * this.scaleRatio}px Arial`,
            fill: "#FFFFFF"
        });
        scoreResultText.setOrigin(0.5);
        this.feedbackContainer.add(scoreResultText);

        const starCount = 5;
        const starSize = 50 * this.scaleRatio;
        const starSpacing = 40 * this.scaleRatio;
        const totalWidth = starCount * starSize + (starCount - 1) * starSpacing;
        const startX = -(totalWidth / 2) + (starSize / 2);

        for (let i = 0; i < starCount; i++) {
            const starX = startX + i * (starSize + starSpacing);

            const starImage = (i < this.score) ? 'bintang_penuh' : 'bintang_kosong';
            const star = this.add.image(starX, -50 * this.scaleRatio, starImage);
            star.setScale(0);
            this.feedbackContainer.add(star);

            this.tweens.add({
                targets: star,
                scale: 0.5 * this.scaleRatio,
                duration: 300,
                delay: i * 200,
                ease: 'Back.out(1.7)',
                onComplete: () => {
                    if (i < this.score) {
                        this.tweens.add({
                            targets: star,
                            scaleX: 0.55 * this.scaleRatio,
                            scaleY: 0.55 * this.scaleRatio,
                            duration: 200,
                            yoyo: true,
                            repeat: 1
                        });
                    }
                }
            });
        }

        let motivationText;
        if (this.score === 5) {
            motivationText = "Hebat!";
        } else if (this.score >= 3) {
            motivationText = "Bagus!";
        } else if (this.score >= 1) {
            motivationText = "Kerja Bagus!";
        } else {
            motivationText = "Jangan Menyerah!";
        }

        const motivation = this.add.text(0, 30 * this.scaleRatio, motivationText, {
            font: `bold ${28 * this.scaleRatio}px Arial`,
            fill: "#FFFFFF",
            stroke: "#000000",
            strokeThickness: 3 * this.scaleRatio
        });
        motivation.setOrigin(0.5);
        this.feedbackContainer.add(motivation);

        var nextLevelButton = this.add.rectangle(0, 120 * this.scaleRatio, 300 * this.scaleRatio, 80 * this.scaleRatio, 0x0B4C5F);
        nextLevelButton.setStrokeStyle(4 * this.scaleRatio, 0xFFFFFF);
        nextLevelButton.setInteractive({ useHandCursor: true });

        var nextLevelText = this.add.text(0, 120 * this.scaleRatio, "Lanjut", {
            font: `bold ${36 * this.scaleRatio}px Arial`,
            fill: "#FFFFFF"
        });
        nextLevelText.setOrigin(0.5);

        this.feedbackContainer.add(nextLevelButton);
        this.feedbackContainer.add(nextLevelText);

        nextLevelButton.on('pointerdown', () => {
            if (this.isInteractionLocked) {
                return;
            }
            
            this.lockInteraction();
            nextLevelButton.disableInteractive();
            
            this.feedbackContainer.destroy();
            this.feedbackContainer = null;

            this.score = 0;
            this.questionCount = 0;
            this.updateProgressBar();
            
            this.isAnimationPlaying = true;
            
            this.suaraPiring.play();
            this.tweens.add({
                targets: this.piringKiri,
                x: this.X_POSITION.CENTER - this.piringJarak,
                rotation: Math.PI * 2,
                duration: 2000,
                ease: 'Power2',
                onComplete: () => {
                    this.tambahkanMakanan();
                    this.isAnimationPlaying = false;
                }
            });

            this.tweens.add({
                targets: this.piringKanan,
                x: this.X_POSITION.CENTER + this.piringJarak,
                rotation: Math.PI * 2,
                duration: 2000,
                ease: 'Power2',
            });
        });

        this.tweens.add({
            targets: this.feedbackContainer,
            scaleX: { from: 0.5, to: 1 },
            scaleY: { from: 0.5, to: 1 },
            alpha: { from: 0, to: 1 },
            duration: 500,
            ease: 'Bounce'
        });
    }

    updateProgressBar() {
        const progressBarY = this.Y_POSITION.BOTTOM - (60 * this.scaleRatio) - (20 * this.scaleRatio / 2) - (70 * this.scaleRatio); // Increased padding to 70

        if (!this.progressContainer) {
            this.progressContainer = this.add.container(this.X_POSITION.CENTER, progressBarY);
            this.progressBarBg = this.add.rectangle(0, 0, 700 * this.scaleRatio, 20 * this.scaleRatio, 0x607D8B);
            this.progressBarBg.setOrigin(0.5);
            this.progressContainer.add(this.progressBarBg);

            this.progressBarFill = this.add.rectangle(-(700 * this.scaleRatio / 2), 0, 0, 20 * this.scaleRatio, 0x4CAF50);
            this.progressBarFill.setOrigin(0, 0.5);
            this.progressContainer.add(this.progressBarFill);

            const segmentWidth = (700 * this.scaleRatio) / this.maxQuestions;
            for (let i = 0; i < this.maxQuestions; i++) {
                const segmentLine = this.add.line(
                    -(700 * this.scaleRatio / 2) + (i + 1) * segmentWidth,
                    0,
                    0, -(20 * this.scaleRatio / 2),
                    0, (20 * this.scaleRatio / 2),
                    0xFFFFFF, 1
                );
                this.progressContainer.add(segmentLine);
            }
        } else {
            this.progressContainer.setPosition(this.X_POSITION.CENTER, progressBarY);
        }

        const completedQuestions = Math.max(0, this.questionCount);
        const progressBarMaxWidth = 700 * this.scaleRatio;

        if (completedQuestions > this.maxQuestions) {
            this.progressBarFill.width = progressBarMaxWidth;
            this.progressBarFill.fillColor = 0x4CAF50;
            return;
        }

        const progressWidth = (completedQuestions / this.maxQuestions) * progressBarMaxWidth;
        this.progressBarFill.width = progressWidth;

        if (progressWidth < progressBarMaxWidth * 0.2) {
            this.progressBarFill.fillColor = 0xFF5722;
        } else if (progressWidth < progressBarMaxWidth * 0.5) {
            this.progressBarFill.fillColor = 0xFFC107;
        } else if (progressWidth < progressBarMaxWidth * 0.8) {
            this.progressBarFill.fillColor = 0x8BC34A;
        } else {
            this.progressBarFill.fillColor = 0x4CAF50;
        }
    }

    showNumberHint() {
        if ((this.angkaKiri && this.angkaKanan) || this.isAnimationPlaying || this.isPopupActive) {
            return;
        }

        this.angkaKiri = this.add.image(this.X_POSITION.LEFT - 200 * this.scaleRatio, this.Y_POSITION.CENTER - 330 * this.scaleRatio, 'angka_' + this.jumlahBuah1);
        this.angkaKiri.setScale(0.4 * this.scaleRatio);

        this.angkaKanan = this.add.image(this.X_POSITION.RIGHT + 200 * this.scaleRatio, this.Y_POSITION.CENTER - 330 * this.scaleRatio, 'angka_' + this.jumlahBuah2);
        this.angkaKanan.setScale(0.4 * this.scaleRatio);

        this.tweens.add({
            targets: this.angkaKiri,
            x: this.X_POSITION.CENTER - this.piringJarak,
            duration: 1000,
            ease: 'Power2'
        });

        this.tweens.add({
            targets: this.angkaKanan,
            x: this.X_POSITION.CENTER + this.piringJarak,
            duration: 1000,
            ease: 'Power2'
        });

        this.numberHintTimer = this.time.delayedCall(3000, () => {
            if (this.angkaKiri) {
                this.angkaKiri.destroy();
                this.angkaKiri = null;
            }
            if (this.angkaKanan) {
                this.angkaKanan.destroy();
                this.angkaKanan = null;
            }
        });
    }

    moveToNextQuestion() {
        this.isQuestionReady = false;
        if (this.numberHintTimer) {
            this.numberHintTimer.remove();
            this.numberHintTimer = null;
        }
        
        this.buahGroup.getChildren().forEach(buah => {
            if (buah.marker) {
                buah.marker.destroy();
                buah.marker = null;
            }
        });

        this.buahGroup.clear(true, true);

        if (this.hasilAngka) {
            this.hasilAngka.destroy();
            this.hasilAngka = null;
        }

        if (this.angkaKiri) {
            this.angkaKiri.destroy();
            this.angkaKiri = null;
        }

        if (this.angkaKanan) {
            this.angkaKanan.destroy();
            this.angkaKanan = null;
        }
        
        // Animate plates off-screen
        this.tweens.add({
            targets: this.piringKiri,
            x: this.X_POSITION.LEFT - 200 * this.scaleRatio,
            duration: 1000,
            ease: 'Power2',
        });

        this.tweens.add({
            targets: this.piringKanan,
            x: this.X_POSITION.RIGHT + 200 * this.scaleRatio,
            duration: 1000,
            ease: 'Power2',
            onComplete: () => {
                this.piringKiri.x = this.X_POSITION.LEFT - 200 * this.scaleRatio;
                this.piringKanan.x = this.X_POSITION.RIGHT + 200 * this.scaleRatio;

                if (this.questionCount >= this.maxQuestions) {
                    this.isAnimationPlaying = false;
                    this.isPopupActive = false;
                    this.showCompletionFeedback(); 
                } else {
                    this.suaraPiring.play();
                    this.tweens.add({
                        targets: this.piringKiri,
                        x: this.X_POSITION.CENTER - this.piringJarak,
                        rotation: Math.PI * 2,
                        duration: 2000,
                        ease: 'Power2',
                        onComplete: () => {
                            this.tambahkanMakanan(); 
                            this.isAnimationPlaying = false;
                            this.isPopupActive = false;
                        }
                    });

                    this.tweens.add({
                        targets: this.piringKanan,
                        x: this.X_POSITION.CENTER + this.piringJarak,
                        rotation: Math.PI * 2,
                        duration: 2000,
                        ease: 'Power2',
                    });
                }
            }
        });
    }

    createAnswerArea() {
        this.answerAreaGroup.clear(true, true); 

        var totalBuah = this.jumlahBuah1 + this.jumlahBuah2;

        var answer = this.add.rectangle(this.X_POSITION.CENTER, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, 700 * this.scaleRatio, 100 * this.scaleRatio, 0xC3E6F3);
        answer.setAlpha(0.7);
        answer.setStrokeStyle(3 * this.scaleRatio, 0x0099ff);
        this.answerAreaGroup.add(answer);

        var questionPrompt = this.add.text(this.X_POSITION.CENTER - 310 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, "Berapa total jumlah buah yang ada di piring?", {
            font: `bold ${24 * this.scaleRatio}px Arial`,
            fill: "#9C27B0",
            wordWrap: { width: 400 * this.scaleRatio }
        });
        questionPrompt.setOrigin(0, 0.5);
        this.answerAreaGroup.add(questionPrompt);

        var answerBoxShadow = this.add.rectangle(this.X_POSITION.CENTER + 200 * this.scaleRatio + 5 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio + 5 * this.scaleRatio, 80 * this.scaleRatio, 80 * this.scaleRatio, 0x333333);
        answerBoxShadow.setAlpha(0.5);
        answerBoxShadow.setScale(1.5, 1);
        this.answerAreaGroup.add(answerBoxShadow);

        var answerBox = this.add.rectangle(this.X_POSITION.CENTER + 200 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, 80 * this.scaleRatio, 80 * this.scaleRatio, 0xFFFFFF);
        answerBox.setStrokeStyle(4 * this.scaleRatio, 0x0099ff);
        answerBox.setScale(1.5, 1);
        this.answerAreaGroup.add(answerBox);

        answerBox.setInteractive({ useHandCursor: true });

        var questionMark = this.add.text(this.X_POSITION.CENTER + 200 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, "?", 
            { font: `bold ${64 * this.scaleRatio}px Arial`, fill: "#000" });
        questionMark.setOrigin(0.5); 
        this.answerAreaGroup.add(questionMark);

        questionMark.setInteractive({ useHandCursor: true });

        this.popupContainer = null;

        const showNumberPopup = () => {
            if (this.popupContainer || this.isInteractionLocked || this.isPopupActive) {
                return;
            }

            this.lockInteraction();
            
            this.isPopupActive = true;

            this.popupContainer = this.add.container(this.X_POSITION.CENTER, this.Y_POSITION.CENTER);

            var popupBg = this.add.rectangle(0, 0, this.game.config.width, this.game.config.height, 0x000000);
            popupBg.setAlpha(0.7);
            popupBg.setInteractive();
            popupBg.on('pointerdown', () => {
                if (this.popupContainer && !this.isInteractionLocked) {
                    this.lockInteraction();
                    this.popupContainer.destroy();
                    this.popupContainer = null;
                    
                    this.time.delayedCall(300, () => {
                        this.isPopupActive = false;
                    });
                }
            });
            this.popupContainer.add(popupBg);

            var popupShadow = this.add.rectangle(10 * this.scaleRatio, 10 * this.scaleRatio, 1000 * this.scaleRatio, 200 * this.scaleRatio, 0x000000);
            popupShadow.setAlpha(0.4);
            this.popupContainer.add(popupShadow);

            var popupPanel = this.add.rectangle(0, 0, 1000 * this.scaleRatio, 200 * this.scaleRatio, 0x1EBBD7);
            popupPanel.setStrokeStyle(6 * this.scaleRatio, 0xFFFFFF);
            popupPanel.setInteractive();
            popupPanel.on('pointerdown', function(pointer) {
                pointer.event.stopPropagation();
            });
            this.popupContainer.add(popupPanel);

            // Close button
            var closeButton = this.add.circle(
                (1000 / 2 - 30) * this.scaleRatio, 
                (-200 / 2 + 30) * this.scaleRatio, 
                25 * this.scaleRatio, 0xFF0000);
            closeButton.setInteractive({ useHandCursor: true });

            var closeX = this.add.text(
                (1000 / 2 - 30) * this.scaleRatio, 
                (-200 / 2 + 30) * this.scaleRatio, 
                "X", {
                font: `bold ${30 * this.scaleRatio}px Arial`,
                fill: "#FFFFFF"
            });
            closeX.setOrigin(0.5);

            closeButton.on('pointerdown', (pointer) => {
                if (this.isInteractionLocked) return;
                
                this.lockInteraction();
                pointer.event.stopPropagation();
                this.popupContainer.destroy();
                this.popupContainer = null;
                
                this.time.delayedCall(300, () => {
                    this.isPopupActive = false;
                });
            });

            this.popupContainer.add(closeButton);
            this.popupContainer.add(closeX);

            this.tweens.add({
                targets: this.popupContainer,
                scaleX: { from: 0.8, to: 1 },
                scaleY: { from: 0.8, to: 1 },
                alpha: { from: 0.8, to: 1 },
                duration: 200,
                ease: 'Power2'
            });

            var buttonSize = 80 * this.scaleRatio;
            var buttonSpacing = 20 * this.scaleRatio;
            var startX = -((buttonSize + buttonSpacing) * 5) + (buttonSize / 2) + (buttonSpacing / 2);
            var buttonY = 0;

            for (let i = 1; i <= 10; i++) {
                var buttonX = startX + (i - 1) * (buttonSize + buttonSpacing);

                var circleShadow = this.add.circle(buttonX + 3 * this.scaleRatio, buttonY + 3 * this.scaleRatio, buttonSize / 2, 0x000000, 0.3);
                this.popupContainer.add(circleShadow);

                var circle = this.add.circle(buttonX, buttonY, buttonSize / 2, 0x0B4C5F);
                circle.setStrokeStyle(4 * this.scaleRatio, 0xFFFFFF);
                circle.setInteractive({ useHandCursor: true });

                var numberText = this.add.text(buttonX, buttonY, i.toString(), {
                    font: `bold ${40 * this.scaleRatio}px Arial`,
                    fill: "#FFFFFF"
                });
                numberText.setOrigin(0.5);

                this.popupContainer.add(circle);
                this.popupContainer.add(numberText);

                circle.on('pointerdown', (pointer) => {
                    if (this.isInteractionLocked) {
                        return;
                    }
                    
                    this.lockInteraction();
                    
                    this.popupContainer.getAll().forEach(item => {
                        if (item.input) {
                            item.disableInteractive();
                        }
                    });
                    
                    pointer.event.stopPropagation();

                    questionMark.setText(i.toString());

                    this.isAnimationPlaying = true;

                    if (i === totalBuah) {
                        answerBox.setFillStyle(0x00FF00, 1);
                        this.suaraBenar.play();

                        this.score++;
                        this.updateProgressBar();
                        
                        this.hasilAngka = this.add.image(this.X_POSITION.CENTER, this.Y_POSITION.CENTER - 250 * this.scaleRatio, 'angka_' + totalBuah);
                        this.hasilAngka.setScale(0.6 * this.scaleRatio);

                        var lineLeftStartX = this.X_POSITION.CENTER - 270 * this.scaleRatio;
                        var lineLeftStartY = this.Y_POSITION.CENTER - 320 * this.scaleRatio;
                        var lineLeftEndX = this.X_POSITION.CENTER - 50 * this.scaleRatio;
                        var lineLeftEndY = this.Y_POSITION.CENTER - 250 * this.scaleRatio;
                        
                        var lineLeft = this.add.graphics();
                        lineLeft.lineStyle(5 * this.scaleRatio, 0x000000, 1);
                        lineLeft.beginPath();
                        lineLeft.moveTo(lineLeftStartX, lineLeftStartY);
                        lineLeft.lineTo(lineLeftEndX, lineLeftEndY);
                        lineLeft.closePath();
                        lineLeft.strokePath();

                        var lineRightStartX = this.X_POSITION.CENTER + 50 * this.scaleRatio;
                        var lineRightStartY = this.Y_POSITION.CENTER - 250 * this.scaleRatio;
                        var lineRightEndX = this.X_POSITION.CENTER + 270 * this.scaleRatio;
                        var lineRightEndY = this.Y_POSITION.CENTER - 320 * this.scaleRatio;

                        var lineRight = this.add.graphics();
                        lineRight.lineStyle(5 * this.scaleRatio, 0x000000, 1);
                        lineRight.beginPath();
                        lineRight.moveTo(lineRightStartX, lineRightStartY);
                        lineRight.lineTo(lineRightEndX, lineRightEndY);
                        lineRight.closePath();
                        lineRight.strokePath();
                        
                        this.time.delayedCall(500, () => {
                            this.answerAreaGroup.clear(true, true);
                            
                            var answer = this.add.rectangle(this.X_POSITION.CENTER, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, 700 * this.scaleRatio, 100 * this.scaleRatio, 0xC3E6F3);
                            answer.setAlpha(0.7);
                            answer.setStrokeStyle(3 * this.scaleRatio, 0x0099ff);
                            this.answerAreaGroup.add(answer);

                            var style = { font: `bold ${48 * this.scaleRatio}px Arial`, fill: "#9C27B0" };

                            var buah1Text = this.add.text(this.X_POSITION.CENTER - 310 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, this.jumlahBuah1.toString(), style);
                            buah1Text.setOrigin(0.5);
                            this.answerAreaGroup.add(buah1Text);

                            var buah1 = this.add.image(this.X_POSITION.CENTER - 250 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, 'buah_1');
                            buah1.setScale(0.4 * this.scaleRatio);
                            this.answerAreaGroup.add(buah1);

                            var plusText = this.add.text(this.X_POSITION.CENTER - 200 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, "+", style);
                            plusText.setOrigin(0.5);
                            this.answerAreaGroup.add(plusText);

                            var buah2Text = this.add.text(this.X_POSITION.CENTER - 150 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, this.jumlahBuah2.toString(), style);
                            buah2Text.setOrigin(0.5);
                            this.answerAreaGroup.add(buah2Text);

                            var buah2 = this.add.image(this.X_POSITION.CENTER - 90 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, 'buah_2');
                            buah2.setScale(0.4 * this.scaleRatio);
                            this.answerAreaGroup.add(buah2);

                            var equalsText = this.add.text(this.X_POSITION.CENTER - 40 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, "=", style);
                            equalsText.setOrigin(0.5);
                            this.answerAreaGroup.add(equalsText);

                            var answerBoxShadow = this.add.rectangle(this.X_POSITION.CENTER + 80 * this.scaleRatio + 5 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio + 5 * this.scaleRatio, 80 * this.scaleRatio, 80 * this.scaleRatio, 0x333333);
                            answerBoxShadow.setAlpha(0.5);
                            answerBoxShadow.setScale(1.5, 1);
                            this.answerAreaGroup.add(answerBoxShadow);

                            var answerBox = this.add.rectangle(this.X_POSITION.CENTER + 80 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, 80 * this.scaleRatio, 80 * this.scaleRatio, 0xFFFFFF);
                            answerBox.setStrokeStyle(4 * this.scaleRatio, 0x0099ff);
                            answerBox.setScale(1.5, 1);
                            this.answerAreaGroup.add(answerBox);

                            var answerText = this.add.text(this.X_POSITION.CENTER + 80 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, totalBuah.toString(), 
                                { font: `bold ${64 * this.scaleRatio}px Arial`, fill: "#000" });
                            answerText.setOrigin(0.5);
                            this.answerAreaGroup.add(answerText);

                            var buah1Akhir = this.add.image(this.X_POSITION.CENTER + 190 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, 'buah_1');
                            buah1Akhir.setScale(0.4 * this.scaleRatio);
                            this.answerAreaGroup.add(buah1Akhir);

                            var buah2Akhir = this.add.image(this.X_POSITION.CENTER + 250 * this.scaleRatio, this.Y_POSITION.BOTTOM - 60 * this.scaleRatio, 'buah_2');
                            buah2Akhir.setScale(0.4 * this.scaleRatio);
                            this.answerAreaGroup.add(buah2Akhir);
                        });

                        this.buahGroup.getChildren().forEach(buah => {
                            if (buah.marker) {
                                buah.marker.destroy();
                                buah.marker = null;
                            }
                        });

                        this.time.delayedCall(3000, () => {
                            this.buahGroup.clear(true, true);

                            if (lineLeft) lineLeft.destroy();
                            if (lineRight) lineRight.destroy();
                            
                            if (this.hasilAngka) {
                                this.hasilAngka.destroy();
                                this.hasilAngka = null;
                            }

                            this.moveToNextQuestion();
                        });
                    } else {
                        answerBox.setFillStyle(0xFF0000, 1);
                        this.suaraSalah.play();
                        
                        this.attemptsLeft--;
                        
                        if (this.attemptsLeft <= 0) {
                            this.time.delayedCall(1000, () => {
                                this.isAnimationPlaying = false;
                                this.moveToNextQuestion();
                            });
                        } else {
                            this.time.delayedCall(1000, () => {
                                answerBox.setFillStyle(0xFFFFFF, 1);
                                questionMark.setText("?");
                                this.isAnimationPlaying = false;
                                this.isPopupActive = false;
                            }, [], this);
                        }
                    }

                    this.popupContainer.destroy();
                    this.popupContainer = null;
                });
            }
        };

        answerBox.on('pointerdown', () => {
            if (!this.isInteractionLocked && !this.isAnimationPlaying && !this.isPopupActive) {
                showNumberPopup();
            }
        });

        questionMark.on('pointerdown', () => {
            if (!this.isInteractionLocked && !this.isAnimationPlaying && !this.isPopupActive) {
                showNumberPopup();
            }
        });
    }
}

export default GameScene;
