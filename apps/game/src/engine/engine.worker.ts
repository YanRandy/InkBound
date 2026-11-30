/// <reference lib="webworker" />
import { expose } from 'comlink';
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import { EngineCore } from './core';

/** Le moteur tourne ici, hors du thread de l'interface : l'UI reste fluide. */
expose(new EngineCore(demo.pack));
