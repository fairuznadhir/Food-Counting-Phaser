import Phaser from 'phaser';
import GameScene from './scenes/GameScene';
import { layoutSize } from './global_variable'; 

const config = {
    type: Phaser.AUTO,
    width: window.innerWidth,
    height: window.innerHeight,
    parent: 'game-container', 
    physics: {
        default: 'arcade',
        arcade: {
            // debug: true
        }
    },
    scene: [GameScene]
};

const game = new Phaser.Game(config);
window.game = game;
