// src/tensorflow.js
import * as tf from '@tensorflow/tfjs';
import * as blazeface from '@tensorflow-models/blazeface';
import '@tensorflow/tfjs-backend-webgl';

let model = null;

export const loadModel = async () => {
  if (!model) {
    await tf.ready();
    await tf.setBackend('webgl');
    model = await blazeface.load();
    console.log('✅ BlazeFace model loaded!');
  }
  return model;
};

export { tf };
