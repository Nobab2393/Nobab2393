var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/nmap/index.js
var require_nmap = __commonJS({
  "node_modules/nmap/index.js"(exports, module) {
    "use strict";
    function nmap(n, map) {
      var result = new Array(n);
      for (var i = 0; i < n; i++) {
        result[i] = map(i, i, result);
      }
      return result;
    }
    module.exports = nmap;
  }
});

// node_modules/web-audio-engine/lib/utils/AudioDataUtils.js
var require_AudioDataUtils = __commonJS({
  "node_modules/web-audio-engine/lib/utils/AudioDataUtils.js"(exports, module) {
    "use strict";
    var nmap = require_nmap();
    function isAudioData(data) {
      if (!data) {
        return false;
      }
      if (!Number.isFinite(data.sampleRate)) {
        return false;
      }
      if (!Array.isArray(data.channelData)) {
        return false;
      }
      if (!data.channelData.every(function(data2) {
        return data2 instanceof Float32Array;
      })) {
        return false;
      }
      return true;
    }
    function toAudioData(data) {
      if (isAudioData(data)) {
        var numberOfChannels = data.channelData.length;
        var length = numberOfChannels ? data.channelData[0].length : 0;
        var sampleRate = data.sampleRate;
        var channelData = data.channelData;
        return { numberOfChannels, length, sampleRate, channelData };
      }
      if (isAudioBuffer(data)) {
        var _numberOfChannels = data.numberOfChannels;
        var _sampleRate = data.sampleRate;
        var _channelData = nmap(_numberOfChannels, function(_, ch) {
          return data.getChannelData(ch);
        });
        var _length = _numberOfChannels ? _channelData[0].length : 0;
        return { numberOfChannels: _numberOfChannels, length: _length, sampleRate: _sampleRate, channelData: _channelData };
      }
      return { numberOfChannels: 0, length: 0, sampleRate: 0, channelData: [] };
    }
    function isAudioBuffer(data) {
      if (!data) {
        return false;
      }
      if (typeof data.numberOfChannels !== "number") {
        return false;
      }
      if (typeof data.sampleRate !== "number") {
        return false;
      }
      if (typeof data.getChannelData !== "function") {
        return false;
      }
      return true;
    }
    function toAudioBuffer(data, AudioBuffer) {
      data = toAudioData(data);
      var audioBuffer = new AudioBuffer({
        numberOfChannels: data.numberOfChannels,
        length: data.length,
        sampleRate: data.sampleRate
      });
      var audioData = (audioBuffer._impl || audioBuffer).audioData;
      audioData.numberOfChannels = data.numberOfChannels;
      audioData.length = data.length;
      audioData.sampleRate = data.sampleRate;
      audioData.channelData = data.channelData;
      return audioBuffer;
    }
    module.exports = { isAudioData, toAudioData, isAudioBuffer, toAudioBuffer };
  }
});

// node_modules/web-audio-engine/lib/impl/EventTarget.js
var require_EventTarget = __commonJS({
  "node_modules/web-audio-engine/lib/impl/EventTarget.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var events = __require("events");
    var EventTarget = (function() {
      function EventTarget2() {
        _classCallCheck(this, EventTarget2);
        this._emitter = new events.EventEmitter();
      }
      _createClass(EventTarget2, [{
        key: "addEventListener",
        value: function addEventListener(type, listener) {
          if (typeof listener === "function") {
            this._emitter.addListener(type, listener);
          }
        }
        /**
         * @param {string}   type
         * @param {function} listener
         */
      }, {
        key: "removeEventListener",
        value: function removeEventListener(type, listener) {
          if (typeof listener === "function") {
            this._emitter.removeListener(type, listener);
          }
        }
        /**
         * @param {string}   type
         * @param {function} oldListener
         * @param {function} newListener
         */
      }, {
        key: "replaceEventListener",
        value: function replaceEventListener(type, oldListener, newListener) {
          this.removeEventListener(type, oldListener);
          this.addEventListener(type, newListener);
        }
        /**
         * @param {object} event
         * @param {string} event.type
         */
      }, {
        key: "dispatchEvent",
        value: function dispatchEvent(event) {
          this._emitter.emit(event.type, event);
        }
      }]);
      return EventTarget2;
    })();
    module.exports = EventTarget;
  }
});

// node_modules/web-audio-engine/lib/impl/core/AudioData.js
var require_AudioData = __commonJS({
  "node_modules/web-audio-engine/lib/impl/core/AudioData.js"(exports, module) {
    "use strict";
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var nmap = require_nmap();
    var AudioData = (
      /**
       * @param {number} numberOfChannels
       * @param {number} length
       * @param {number} sampleRate
       */
      function AudioData2(numberOfChannels, length, sampleRate) {
        var _this = this;
        _classCallCheck(this, AudioData2);
        this.numberOfChannels = numberOfChannels | 0;
        this.length = length | 0;
        this.sampleRate = sampleRate | 0;
        this.channelData = nmap(this.numberOfChannels, function() {
          return new Float32Array(_this.length);
        });
      }
    );
    module.exports = AudioData;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/clamp.js
var require_clamp = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/clamp.js"(exports, module) {
    "use strict";
    function clamp2(value, minValue, maxValue) {
      return Math.max(minValue, Math.min(value, maxValue));
    }
    module.exports = clamp2;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/defaults.js
var require_defaults = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/defaults.js"(exports, module) {
    "use strict";
    function defaults(value, defaultValue) {
      return typeof value !== "undefined" ? value : defaultValue;
    }
    module.exports = defaults;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/defineProp.js
var require_defineProp = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/defineProp.js"(exports, module) {
    "use strict";
    function defineProp(target, name, value) {
      Object.defineProperty(target, name, { value, enumerable: false, writable: true, configurable: true });
    }
    module.exports = defineProp;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/fill.js
var require_fill = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/fill.js"(exports, module) {
    "use strict";
    function fill(list, value) {
      if (list.fill) {
        return list.fill(value);
      }
      for (var i = 0, imax = list.length; i < imax; i++) {
        list[i] = value;
      }
      return list;
    }
    module.exports = fill;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/fillRange.js
var require_fillRange = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/fillRange.js"(exports, module) {
    "use strict";
    function fillRange(list, value, start, end) {
      if (list.fill) {
        return list.fill(value, start, end);
      }
      for (var i = start; i < end; i++) {
        list[i] = value;
      }
      return list;
    }
    module.exports = fillRange;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/normalize.js
var require_normalize = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/normalize.js"(exports, module) {
    "use strict";
    var clamp2 = require_clamp();
    function normalize(value, minValue, maxValue) {
      var val = (value - minValue) / (maxValue - minValue);
      return clamp2(val, 0, 1);
    }
    module.exports = normalize;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/toArrayIfNeeded.js
var require_toArrayIfNeeded = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/toArrayIfNeeded.js"(exports, module) {
    "use strict";
    function toArrayIfNeeded(value) {
      return Array.isArray(value) ? value : [value];
    }
    module.exports = toArrayIfNeeded;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/toAudioTime.js
var require_toAudioTime = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/toAudioTime.js"(exports, module) {
    "use strict";
    function toAudioTime(str) {
      if (Number.isFinite(+str)) {
        return Math.max(0, +str);
      }
      var matched = ("" + str).match(/^(?:(\d\d+):)?(\d\d?):(\d\d?(?:\.\d+)?)$/);
      if (matched) {
        var hours = +matched[1] | 0;
        var minutes = +matched[2];
        var seconds = +matched[3];
        return hours * 3600 + minutes * 60 + seconds;
      }
      return 0;
    }
    module.exports = toAudioTime;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/toDecibel.js
var require_toDecibel = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/toDecibel.js"(exports, module) {
    "use strict";
    function toDecibel(value) {
      return 20 * Math.log10(value);
    }
    module.exports = toDecibel;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/toGain.js
var require_toGain = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/toGain.js"(exports, module) {
    "use strict";
    function toGain(value) {
      return Math.sqrt(Math.pow(10, value / 10));
    }
    module.exports = toGain;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/toImpl.js
var require_toImpl = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/toImpl.js"(exports, module) {
    "use strict";
    function toImpl(value) {
      return value._impl || value;
    }
    module.exports = toImpl;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/toNumber.js
var require_toNumber = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/toNumber.js"(exports, module) {
    "use strict";
    function toNumber(value) {
      return +value || 0;
    }
    module.exports = toNumber;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/toPowerOfTwo.js
var require_toPowerOfTwo = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/toPowerOfTwo.js"(exports, module) {
    "use strict";
    function toPowerOfTwo(value, round) {
      round = round || Math.round;
      return 1 << round(Math.log(value) / Math.log(2));
    }
    module.exports = toPowerOfTwo;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/toValidBitDepth.js
var require_toValidBitDepth = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/toValidBitDepth.js"(exports, module) {
    "use strict";
    "use stirct";
    function toValidBitDepth(value) {
      value = value | 0;
      if (value === 8 || value === 16 || value === 32) {
        return value;
      }
      return 16;
    }
    module.exports = toValidBitDepth;
  }
});

// node_modules/web-audio-engine/lib/constants/index.js
var require_constants = __commonJS({
  "node_modules/web-audio-engine/lib/constants/index.js"(exports, module) {
    "use strict";
    module.exports = {
      MIN_SAMPLERATE: 3e3,
      MAX_SAMPLERATE: 192e3,
      MIN_NUMBER_OF_CHANNELS: 1,
      MAX_NUMBER_OF_CHANNELS: 32,
      MIN_BLOCK_SIZE: 8,
      MAX_BLOCK_SIZE: 1024
    };
  }
});

// node_modules/web-audio-engine/lib/utils/utils/toValidBlockSize.js
var require_toValidBlockSize = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/toValidBlockSize.js"(exports, module) {
    "use strict";
    var clamp2 = require_clamp();
    var toPowerOfTwo = require_toPowerOfTwo();
    var _require = require_constants();
    var MIN_BLOCK_SIZE = _require.MIN_BLOCK_SIZE;
    var MAX_BLOCK_SIZE = _require.MAX_BLOCK_SIZE;
    function toValidBlockSize(value) {
      return clamp2(toPowerOfTwo(value), MIN_BLOCK_SIZE, MAX_BLOCK_SIZE);
    }
    module.exports = toValidBlockSize;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/toValidNumberOfChannels.js
var require_toValidNumberOfChannels = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/toValidNumberOfChannels.js"(exports, module) {
    "use strict";
    var toNumber = require_toNumber();
    var clamp2 = require_clamp();
    var _require = require_constants();
    var MAX_NUMBER_OF_CHANNELS = _require.MAX_NUMBER_OF_CHANNELS;
    function toValidNumberOfChannels(value) {
      return clamp2(toNumber(value), 1, MAX_NUMBER_OF_CHANNELS) | 0;
    }
    module.exports = toValidNumberOfChannels;
  }
});

// node_modules/web-audio-engine/lib/utils/utils/toValidSampleRate.js
var require_toValidSampleRate = __commonJS({
  "node_modules/web-audio-engine/lib/utils/utils/toValidSampleRate.js"(exports, module) {
    "use strict";
    var toNumber = require_toNumber();
    var clamp2 = require_clamp();
    var _require = require_constants();
    var MIN_SAMPLERATE = _require.MIN_SAMPLERATE;
    var MAX_SAMPLERATE = _require.MAX_SAMPLERATE;
    function toValidSampleRate(value) {
      return clamp2(toNumber(value), MIN_SAMPLERATE, MAX_SAMPLERATE) | 0;
    }
    module.exports = toValidSampleRate;
  }
});

// node_modules/web-audio-engine/lib/utils/index.js
var require_utils = __commonJS({
  "node_modules/web-audio-engine/lib/utils/index.js"(exports, module) {
    "use strict";
    module.exports.clamp = require_clamp();
    module.exports.defaults = require_defaults();
    module.exports.defineProp = require_defineProp();
    module.exports.fill = require_fill();
    module.exports.fillRange = require_fillRange();
    module.exports.normalize = require_normalize();
    module.exports.toArrayIfNeeded = require_toArrayIfNeeded();
    module.exports.toAudioTime = require_toAudioTime();
    module.exports.toDecibel = require_toDecibel();
    module.exports.toGain = require_toGain();
    module.exports.toImpl = require_toImpl();
    module.exports.toNumber = require_toNumber();
    module.exports.toPowerOfTwo = require_toPowerOfTwo();
    module.exports.toValidBitDepth = require_toValidBitDepth();
    module.exports.toValidBlockSize = require_toValidBlockSize();
    module.exports.toValidNumberOfChannels = require_toValidNumberOfChannels();
    module.exports.toValidSampleRate = require_toValidSampleRate();
  }
});

// node_modules/web-audio-engine/lib/constants/ChannelInterpretation.js
var require_ChannelInterpretation = __commonJS({
  "node_modules/web-audio-engine/lib/constants/ChannelInterpretation.js"(exports, module) {
    "use strict";
    module.exports = {
      SPEAKERS: "speakers",
      DISCRETE: "discrete"
    };
  }
});

// node_modules/web-audio-engine/lib/impl/core/AudioBus.js
var require_AudioBus = __commonJS({
  "node_modules/web-audio-engine/lib/impl/core/AudioBus.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var AudioData = require_AudioData();
    var _require = require_utils();
    var fill = _require.fill;
    var _require2 = require_ChannelInterpretation();
    var DISCRETE = _require2.DISCRETE;
    var DSPAlgorithm = {};
    var AudioBus = (function() {
      function AudioBus2(numberOfChannels, length, sampleRate) {
        _classCallCheck(this, AudioBus2);
        this.audioData = new AudioData(numberOfChannels, length, sampleRate);
        this.isSilent = true;
        this.channelInterpretation = DISCRETE;
      }
      _createClass(AudioBus2, [{
        key: "getChannelInterpretation",
        value: function getChannelInterpretation() {
          return this.channelInterpretation;
        }
        /**
         * @param {string} value - [ SPEAKERS, DISCRETE ]
         */
      }, {
        key: "setChannelInterpretation",
        value: function setChannelInterpretation(value) {
          this.channelInterpretation = value;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getNumberOfChannels",
        value: function getNumberOfChannels() {
          return this.audioData.numberOfChannels;
        }
        /**
         * @param {number} numberOfChannels
         */
      }, {
        key: "setNumberOfChannels",
        value: function setNumberOfChannels(numberOfChannels) {
          var audioBus = new AudioBus2(numberOfChannels, this.getLength(), this.getSampleRate());
          audioBus.channelInterpretation = this.channelInterpretation;
          audioBus.sumFrom(this);
          this.audioData = audioBus.audioData;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getLength",
        value: function getLength() {
          return this.audioData.length;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getSampleRate",
        value: function getSampleRate() {
          return this.audioData.sampleRate;
        }
        /**
         * @return {Float32Array[]}
         */
      }, {
        key: "getChannelData",
        value: function getChannelData() {
          return this.audioData.channelData;
        }
        /**
         * @return {Float32Array[]}
         */
      }, {
        key: "getMutableData",
        value: function getMutableData() {
          this.isSilent = false;
          return this.audioData.channelData;
        }
        /**
         *
         */
      }, {
        key: "zeros",
        value: function zeros() {
          if (!this.isSilent) {
            var channelData = this.audioData.channelData;
            for (var i = 0, imax = channelData.length; i < imax; i++) {
              fill(channelData[i], 0);
            }
          }
          this.isSilent = true;
        }
        /**
         * @param {AudioBus} audioBus
         */
      }, {
        key: "copyFrom",
        value: function copyFrom(audioBus) {
          var source = audioBus.audioData.channelData;
          var destination = this.audioData.channelData;
          var numberOfChannels = destination.length;
          for (var ch = 0; ch < numberOfChannels; ch++) {
            destination[ch].set(source[ch]);
          }
          this.isSilent = audioBus.isSilent;
        }
        /**
         * @param {AudioBus} audioBus
         * @param {number}   offset
         */
      }, {
        key: "copyFromWithOffset",
        value: function copyFromWithOffset(audioBus, offset) {
          var source = audioBus.audioData.channelData;
          var destination = this.audioData.channelData;
          var numberOfChannels = destination.length;
          offset = offset | 0;
          for (var ch = 0; ch < numberOfChannels; ch++) {
            destination[ch].set(source[ch], offset);
          }
          this.isSilent = this.isSilent && audioBus.isSilent;
        }
        /**
         * @param {AudioBus} audioBus
         */
      }, {
        key: "sumFrom",
        value: function sumFrom(audioBus) {
          if (audioBus.isSilent) {
            return;
          }
          var source = audioBus.audioData.channelData;
          var destination = this.audioData.channelData;
          this._sumFrom(source, destination, audioBus.getLength());
        }
        /**
         * @param {AudioBus} audioBus
         * @param {number}   offset
         */
      }, {
        key: "sumFromWithOffset",
        value: function sumFromWithOffset(audioBus, offset) {
          if (audioBus.isSilent) {
            return;
          }
          offset = offset | 0;
          var source = audioBus.audioData.channelData;
          var destination = this.audioData.channelData.map(function(data) {
            return data.subarray(offset);
          });
          this._sumFrom(source, destination, audioBus.getLength());
        }
        /**
         * @private
         */
      }, {
        key: "_sumFrom",
        value: function _sumFrom(source, destination, length) {
          var mixFunction = void 0;
          var algoIndex = source.length * 1e3 + destination.length;
          if (this.channelInterpretation === DISCRETE) {
            algoIndex += 2e6;
          } else {
            algoIndex += 1e6;
          }
          mixFunction = DSPAlgorithm[algoIndex] || DSPAlgorithm[0];
          if (this.isSilent && mixFunction.set) {
            mixFunction = mixFunction.set;
          }
          mixFunction(source, destination, length);
          this.isSilent = false;
        }
      }]);
      return AudioBus2;
    })();
    DSPAlgorithm[0] = function(source, destination, length) {
      var numberOfChannels = Math.min(source.length, destination.length);
      for (var ch = 0; ch < numberOfChannels; ch++) {
        for (var i = 0; i < length; i++) {
          destination[ch][i] += source[ch][i];
        }
      }
    };
    DSPAlgorithm[0].set = function(source, destination) {
      var numberOfChannels = Math.min(source.length, destination.length);
      for (var ch = 0; ch < numberOfChannels; ch++) {
        destination[ch].set(source[ch]);
      }
    };
    DSPAlgorithm[1001001] = function(source, destination, length) {
      var output = destination[0];
      var input = source[0];
      for (var i = 0; i < length; i++) {
        output[i] += input[i];
      }
    };
    DSPAlgorithm[1001001].set = function(source, destination) {
      destination[0].set(source[0]);
    };
    DSPAlgorithm[2001001] = DSPAlgorithm[1001001];
    DSPAlgorithm[2001001].set = DSPAlgorithm[1001001].set;
    DSPAlgorithm[1001002] = function(source, destination, length) {
      var outputL = destination[0];
      var outputR = destination[1];
      var input = source[0];
      for (var i = 0; i < length; i++) {
        outputL[i] += input[i];
        outputR[i] += input[i];
      }
    };
    DSPAlgorithm[1001002].set = function(source, destination) {
      destination[0].set(source[0]);
      destination[1].set(source[0]);
    };
    DSPAlgorithm[1001004] = DSPAlgorithm[1001002];
    DSPAlgorithm[1001004].set = DSPAlgorithm[1001002].set;
    DSPAlgorithm[1001006] = function(source, destination, length) {
      var outputC = destination[2];
      var input = source[0];
      for (var i = 0; i < length; i++) {
        outputC[i] += input[i];
      }
    };
    DSPAlgorithm[1001006].set = function(source, destination) {
      destination[2].set(source[0]);
    };
    DSPAlgorithm[1002002] = function(source, destination, length) {
      var outputL = destination[0];
      var outputR = destination[1];
      var inputL = source[0];
      var inputR = source[1];
      for (var i = 0; i < length; i++) {
        outputL[i] += inputL[i];
        outputR[i] += inputR[i];
      }
    };
    DSPAlgorithm[1002002].set = function(source, destination) {
      destination[0].set(source[0]);
      destination[1].set(source[1]);
    };
    DSPAlgorithm[2002002] = DSPAlgorithm[1002002];
    DSPAlgorithm[2002002].set = DSPAlgorithm[1002002].set;
    DSPAlgorithm[1002004] = DSPAlgorithm[1002002];
    DSPAlgorithm[1002004].set = DSPAlgorithm[1002002].set;
    DSPAlgorithm[1002006] = DSPAlgorithm[1002004];
    DSPAlgorithm[1002006].set = DSPAlgorithm[1002004].set;
    DSPAlgorithm[1004006] = function(source, destination, length) {
      var outputL = destination[0];
      var outputR = destination[1];
      var outputSL = destination[4];
      var outputSR = destination[5];
      var inputL = source[0];
      var inputR = source[1];
      var inputSL = source[2];
      var inputSR = source[3];
      for (var i = 0; i < length; i++) {
        outputL[i] += inputL[i];
        outputR[i] += inputR[i];
        outputSL[i] += inputSL[i];
        outputSR[i] += inputSR[i];
      }
    };
    DSPAlgorithm[1004006].set = function(source, destination) {
      destination[0].set(source[0]);
      destination[1].set(source[1]);
      destination[4].set(source[2]);
      destination[5].set(source[3]);
    };
    DSPAlgorithm[1002001] = function(source, destination, length) {
      var output = destination[0];
      var inputL = source[0];
      var inputR = source[1];
      for (var i = 0; i < length; i++) {
        output[i] += 0.5 * (inputL[i] + inputR[i]);
      }
    };
    DSPAlgorithm[1004001] = function(source, destination, length) {
      var output = destination[0];
      var inputL = source[0];
      var inputR = source[1];
      var inputSL = source[2];
      var inputSR = source[3];
      for (var i = 0; i < length; i++) {
        output[i] += 0.25 * (inputL[i] + inputR[i] + inputSL[i] + inputSR[i]);
      }
    };
    DSPAlgorithm[1006001] = function(source, destination, length) {
      var output = destination[0];
      var inputL = source[0];
      var inputR = source[1];
      var inputC = source[2];
      var inputSL = source[4];
      var inputSR = source[5];
      for (var i = 0; i < length; i++) {
        output[i] += 0.7071 * (inputL[i] + inputR[i]) + inputC[i] + 0.5 * (inputSL[i] + inputSR[i]);
      }
    };
    DSPAlgorithm[1004002] = function(source, destination, length) {
      var outputL = destination[0];
      var outputR = destination[1];
      var inputL = source[0];
      var inputR = source[1];
      var inputSL = source[2];
      var inputSR = source[3];
      for (var i = 0; i < length; i++) {
        outputL[i] += 0.5 * (inputL[i] + inputSL[i]);
        outputR[i] += 0.5 * (inputR[i] + inputSR[i]);
      }
    };
    DSPAlgorithm[1006002] = function(source, destination, length) {
      var outputL = destination[0];
      var outputR = destination[1];
      var inputL = source[0];
      var inputR = source[1];
      var inputC = source[2];
      var inputSL = source[4];
      var inputSR = source[5];
      for (var i = 0; i < length; i++) {
        outputL[i] += inputL[i] + 0.7071 * (inputC[i] + inputSL[i]);
        outputR[i] += inputR[i] + 0.7071 * (inputC[i] + inputSR[i]);
      }
    };
    DSPAlgorithm[1006004] = function(source, destination, length) {
      var outputL = destination[0];
      var outputR = destination[1];
      var outputSL = destination[2];
      var outputSR = destination[3];
      var inputL = source[0];
      var inputR = source[1];
      var inputC = source[2];
      var inputSL = source[4];
      var inputSR = source[5];
      for (var i = 0; i < length; i++) {
        outputL[i] += inputL[i] + 0.7071 * inputC[i];
        outputR[i] += inputR[i] + 0.7071 * inputC[i];
        outputSL[i] += inputSL[i];
        outputSR[i] += inputSR[i];
      }
    };
    module.exports = AudioBus;
  }
});

// node_modules/web-audio-engine/lib/constants/ChannelCountMode.js
var require_ChannelCountMode = __commonJS({
  "node_modules/web-audio-engine/lib/constants/ChannelCountMode.js"(exports, module) {
    "use strict";
    module.exports = {
      MAX: "max",
      CLAMPED_MAX: "clamped-max",
      EXPLICIT: "explicit"
    };
  }
});

// node_modules/web-audio-engine/lib/impl/core/AudioNodeInput.js
var require_AudioNodeInput = __commonJS({
  "node_modules/web-audio-engine/lib/impl/core/AudioNodeInput.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var AudioBus = require_AudioBus();
    var _require = require_utils();
    var toValidNumberOfChannels = _require.toValidNumberOfChannels;
    var _require2 = require_ChannelCountMode();
    var CLAMPED_MAX = _require2.CLAMPED_MAX;
    var EXPLICIT = _require2.EXPLICIT;
    var _require3 = require_ChannelInterpretation();
    var SPEAKERS = _require3.SPEAKERS;
    var AudioNodeInput = (function() {
      function AudioNodeInput2(opts) {
        _classCallCheck(this, AudioNodeInput2);
        var node = opts.node;
        var index = opts.index;
        var numberOfChannels = opts.numberOfChannels;
        var channelCount = opts.channelCount;
        var channelCountMode = opts.channelCountMode;
        this.node = node;
        this.index = index | 0;
        this.bus = new AudioBus(numberOfChannels, node.blockSize, node.sampleRate);
        this.bus.setChannelInterpretation(SPEAKERS);
        this.outputs = [];
        this._disabledOutputs = /* @__PURE__ */ new WeakSet();
        this._channelCount = channelCount | 0;
        this._channelCountMode = channelCountMode;
      }
      _createClass(AudioNodeInput2, [{
        key: "getChannelCount",
        value: function getChannelCount() {
          return this._channelCount;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setChannelCount",
        value: function setChannelCount(value) {
          var channelCount = toValidNumberOfChannels(value);
          if (channelCount !== this._channelCount) {
            this._channelCount = channelCount;
            this.updateNumberOfChannels();
          }
        }
        /**
         * @return {number}
         */
      }, {
        key: "getChannelCountMode",
        value: function getChannelCountMode() {
          return this._channelCountMode;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setChannelCountMode",
        value: function setChannelCountMode(value) {
          if (value !== this._channelCountMode) {
            this._channelCountMode = value;
            this.updateNumberOfChannels();
          }
        }
        /**
         * @return {string}
         */
      }, {
        key: "getChannelInterpretation",
        value: function getChannelInterpretation() {
          return this.bus.getChannelInterpretation();
        }
        /**
         * @param {string} value
         */
      }, {
        key: "setChannelInterpretation",
        value: function setChannelInterpretation(value) {
          this.bus.setChannelInterpretation(value);
        }
        /**
         * @return {number}
         */
      }, {
        key: "getNumberOfChannels",
        value: function getNumberOfChannels() {
          return this.bus.getNumberOfChannels();
        }
        /**
         *
         */
      }, {
        key: "computeNumberOfChannels",
        value: function computeNumberOfChannels() {
          if (this._channelCountMode === EXPLICIT) {
            return this._channelCount;
          }
          var maxChannels = this.outputs.reduce(function(maxChannels2, output) {
            return Math.max(maxChannels2, output.getNumberOfChannels());
          }, 1);
          if (this._channelCountMode === CLAMPED_MAX) {
            return Math.min(this._channelCount, maxChannels);
          }
          return maxChannels;
        }
        /**
         *
         */
      }, {
        key: "updateNumberOfChannels",
        value: function updateNumberOfChannels() {
          var numberOfChannels = this.computeNumberOfChannels();
          if (numberOfChannels !== this.bus.getNumberOfChannels()) {
            this.bus.setNumberOfChannels(numberOfChannels);
            this.node.channelDidUpdate(numberOfChannels);
          }
        }
        /**
         * @return {boolean}
         */
      }, {
        key: "isEnabled",
        value: function isEnabled() {
          return this.outputs.length !== 0;
        }
        /**
         * @param {AudioNodeOutput} output
         */
      }, {
        key: "enableFrom",
        value: function enableFrom(output) {
          if (moveItem(output, this._disabledOutputs, this.outputs)) {
            this.inputDidUpdate();
          }
        }
        /**
         * @param {AudioNodeOutput} output
         */
      }, {
        key: "disableFrom",
        value: function disableFrom(output) {
          if (moveItem(output, this.outputs, this._disabledOutputs)) {
            this.inputDidUpdate();
          }
        }
        /**
         * @param {AudioNodeOutput} output
         */
      }, {
        key: "connectFrom",
        value: function connectFrom(output) {
          if (output.isEnabled()) {
            if (addItem(output, this.outputs)) {
              this.inputDidUpdate();
            }
          } else {
            addItem(output, this._disabledOutputs);
          }
        }
        /**
         * @param {AudioNodeOutput} output
         */
      }, {
        key: "disconnectFrom",
        value: function disconnectFrom(output) {
          if (output.isEnabled()) {
            if (removeItem(output, this.outputs)) {
              this.inputDidUpdate();
            }
          } else {
            removeItem(output, this._disabledOutputs);
          }
        }
        /**
         *
         */
      }, {
        key: "inputDidUpdate",
        value: function inputDidUpdate() {
          this.updateNumberOfChannels();
          if (this.outputs.length === 0) {
            this.node.disableOutputsIfNecessary();
          } else {
            this.node.enableOutputsIfNecessary();
          }
        }
        /**
         * @return {boolean}
         */
      }, {
        key: "isConnectedFrom",
        value: function isConnectedFrom(node) {
          var _this = this;
          return this.outputs.some(function(target) {
            return target.node === node;
          }) || !!(node && Array.isArray(node.outputs) && node.outputs.some(function(target) {
            return _this._disabledOutputs.has(target);
          }));
        }
        /**
         * @return {AudioBus}
         */
      }, {
        key: "sumAllConnections",
        value: function sumAllConnections() {
          var audioBus = this.bus;
          var outputs = this.outputs;
          audioBus.zeros();
          for (var i = 0, imax = outputs.length; i < imax; i++) {
            audioBus.sumFrom(outputs[i].pull());
          }
          return audioBus;
        }
        /**
         * @return {AudioBus}
         */
      }, {
        key: "pull",
        value: function pull() {
          if (this.outputs.length === 1) {
            var output = this.outputs[0];
            if (output.getNumberOfChannels() === this.getNumberOfChannels()) {
              return this.bus.copyFrom(output.pull());
            }
          }
          return this.sumAllConnections();
        }
      }]);
      return AudioNodeInput2;
    })();
    function addItem(target, destination) {
      if (destination instanceof WeakSet) {
        if (destination.has(target)) {
          return false;
        }
        destination.add(target);
      } else {
        var index = destination.indexOf(target);
        if (index !== -1) {
          return false;
        }
        destination.push(target);
      }
      return true;
    }
    function removeItem(target, source) {
      if (source instanceof WeakSet) {
        if (!source.has(target)) {
          return false;
        }
        source.delete(target);
      } else {
        var index = source.indexOf(target);
        if (index === -1) {
          return false;
        }
        source.splice(index, 1);
      }
      return true;
    }
    function moveItem(target, source, destination) {
      return removeItem(target, source) && addItem(target, destination);
    }
    module.exports = AudioNodeInput;
  }
});

// node_modules/web-audio-engine/lib/impl/core/AudioNodeOutput.js
var require_AudioNodeOutput = __commonJS({
  "node_modules/web-audio-engine/lib/impl/core/AudioNodeOutput.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var AudioBus = require_AudioBus();
    var AudioNodeOutput = (function() {
      function AudioNodeOutput2(opts) {
        _classCallCheck(this, AudioNodeOutput2);
        var node = opts.node;
        var index = opts.index;
        var numberOfChannels = opts.numberOfChannels;
        var enabled = opts.enabled;
        this.node = node;
        this.index = index | 0;
        this.bus = new AudioBus(numberOfChannels, node.blockSize, node.sampleRate);
        this.inputs = [];
        this._enabled = !!enabled;
      }
      _createClass(AudioNodeOutput2, [{
        key: "getNumberOfChannels",
        value: function getNumberOfChannels() {
          return this.bus.getNumberOfChannels();
        }
        /**
         * @param {number} numberOfChannels
         */
      }, {
        key: "setNumberOfChannels",
        value: function setNumberOfChannels(numberOfChannels) {
          if (numberOfChannels !== this.getNumberOfChannels()) {
            var channelInterpretation = this.node.getChannelInterpretation();
            this.bus.setNumberOfChannels(numberOfChannels, channelInterpretation);
            this.inputs.forEach(function(input) {
              input.updateNumberOfChannels();
            });
          }
        }
        /**
         * @return {boolean}
         */
      }, {
        key: "isEnabled",
        value: function isEnabled() {
          return this._enabled;
        }
        /**
         *
         */
      }, {
        key: "enable",
        value: function enable() {
          var _this = this;
          if (!this._enabled) {
            this._enabled = true;
            this.inputs.forEach(function(input) {
              input.enableFrom(_this);
            });
          }
        }
        /**
         *
         */
      }, {
        key: "disable",
        value: function disable() {
          var _this2 = this;
          if (this._enabled) {
            this._enabled = false;
            this.inputs.forEach(function(input) {
              input.disableFrom(_this2);
            });
          }
        }
        /**
         *
         */
      }, {
        key: "zeros",
        value: function zeros() {
          this.bus.zeros();
        }
        /**
         * @param {AudioNode|AudioParam} destination
         * @param {number}               index
         */
      }, {
        key: "connect",
        value: function connect(destination, input) {
          var target = destination.inputs[input | 0];
          if (this.inputs.indexOf(target) === -1) {
            this.inputs.push(target);
            target.connectFrom(this);
          }
        }
        /**
         *
         */
      }, {
        key: "disconnect",
        value: function disconnect() {
          for (var _len = arguments.length, args = Array(_len), _key = 0; _key < _len; _key++) {
            args[_key] = arguments[_key];
          }
          var isTargetToDisconnect = args.length === 1 ? function(target2) {
            return target2.node === args[0];
          } : args.length === 2 ? function(target2) {
            return target2.node === args[0] && target2.index === args[1];
          } : function() {
            return true;
          };
          for (var i = this.inputs.length - 1; i >= 0; i--) {
            var target = this.inputs[i];
            if (isTargetToDisconnect(target)) {
              target.disconnectFrom(this);
              this.inputs.splice(i, 1);
            }
          }
        }
        /**
         * @return {boolean}
         */
      }, {
        key: "isConnectedTo",
        value: function isConnectedTo(node) {
          return this.inputs.some(function(target) {
            return target.node === node;
          });
        }
        /**
         * @return {AudioBus}
         */
      }, {
        key: "pull",
        value: function pull() {
          this.node.processIfNecessary();
          return this.bus;
        }
      }]);
      return AudioNodeOutput2;
    })();
    module.exports = AudioNodeOutput;
  }
});

// node_modules/web-audio-engine/lib/constants/AudioParamEvent.js
var require_AudioParamEvent = __commonJS({
  "node_modules/web-audio-engine/lib/constants/AudioParamEvent.js"(exports, module) {
    "use strict";
    module.exports = {
      SET_VALUE_AT_TIME: "setValueAtTime",
      LINEAR_RAMP_TO_VALUE_AT_TIME: "linearRampToValueAtTime",
      EXPONENTIAL_RAMP_TO_VALUE_AT_TIME: "exponentialRampToValueAtTime",
      SET_TARGET_AT_TIME: "setTargetAtTime",
      SET_VALUE_CURVE_AT_TIME: "setValueCurveAtTime"
    };
  }
});

// node_modules/web-audio-engine/lib/utils/AudioParamUtils.js
var require_AudioParamUtils = __commonJS({
  "node_modules/web-audio-engine/lib/utils/AudioParamUtils.js"(exports, module) {
    "use strict";
    var _require = require_AudioParamEvent();
    var SET_VALUE_AT_TIME = _require.SET_VALUE_AT_TIME;
    var _require2 = require_AudioParamEvent();
    var LINEAR_RAMP_TO_VALUE_AT_TIME = _require2.LINEAR_RAMP_TO_VALUE_AT_TIME;
    var _require3 = require_AudioParamEvent();
    var EXPONENTIAL_RAMP_TO_VALUE_AT_TIME = _require3.EXPONENTIAL_RAMP_TO_VALUE_AT_TIME;
    var _require4 = require_AudioParamEvent();
    var SET_TARGET_AT_TIME = _require4.SET_TARGET_AT_TIME;
    var _require5 = require_AudioParamEvent();
    var SET_VALUE_CURVE_AT_TIME = _require5.SET_VALUE_CURVE_AT_TIME;
    function computeValueAtTime(timeline, time, defaultValue) {
      var value = defaultValue;
      for (var i = 0, imax = timeline.length; i < imax; i++) {
        var e0 = timeline[i];
        var e1 = timeline[i + 1];
        var t0 = Math.min(time, e1 ? e1.time : time);
        if (time < e0.time) {
          break;
        }
        switch (e0.type) {
          case SET_VALUE_AT_TIME:
          case LINEAR_RAMP_TO_VALUE_AT_TIME:
          case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
            value = e0.args[0];
            break;
          case SET_TARGET_AT_TIME:
            value = getTargetValueAtTime(t0, value, e0.args[0], e0.args[1], e0.args[2]);
            break;
          case SET_VALUE_CURVE_AT_TIME:
            value = getValueCurveAtTime(t0, e0.args[0], e0.args[1], e0.args[2]);
            break;
        }
        if (e1) {
          switch (e1.type) {
            case LINEAR_RAMP_TO_VALUE_AT_TIME:
              value = getLinearRampToValueAtTime(t0, value, e1.args[0], e0.time, e1.args[1]);
              break;
            case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
              value = getExponentialRampToValueAtTime(t0, value, e1.args[0], e0.time, e1.args[1]);
              break;
          }
        }
      }
      return value;
    }
    function getLinearRampToValueAtTime(t, v0, v1, t0, t1) {
      var a;
      if (t <= t0) {
        return v0;
      }
      if (t1 <= t) {
        return v1;
      }
      a = (t - t0) / (t1 - t0);
      return v0 + a * (v1 - v0);
    }
    function getExponentialRampToValueAtTime(t, v0, v1, t0, t1) {
      var a;
      if (t <= t0) {
        return v0;
      }
      if (t1 <= t) {
        return v1;
      }
      a = (t - t0) / (t1 - t0);
      return v0 * Math.pow(v1 / v0, a);
    }
    function getTargetValueAtTime(t, v0, v1, t0, timeConstant) {
      if (t <= t0) {
        return v0;
      }
      return v1 + (v0 - v1) * Math.exp((t0 - t) / timeConstant);
    }
    function getValueCurveAtTime(t, curve, t0, duration) {
      var x, ix, i0, i1;
      var y0, y1, a;
      x = (t - t0) / duration;
      ix = x * (curve.length - 1);
      i0 = ix | 0;
      i1 = i0 + 1;
      if (curve.length <= i1) {
        return curve[curve.length - 1];
      }
      y0 = curve[i0];
      y1 = curve[i1];
      a = ix % 1;
      return y0 + a * (y1 - y0);
    }
    module.exports = { computeValueAtTime, getLinearRampToValueAtTime, getExponentialRampToValueAtTime, getTargetValueAtTime, getValueCurveAtTime };
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/AudioParam.js
var require_AudioParam = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/AudioParam.js"(exports, module) {
    "use strict";
    var AudioParamUtils = require_AudioParamUtils();
    var _require = require_utils();
    var fill = _require.fill;
    var _require2 = require_AudioParamEvent();
    var SET_VALUE_AT_TIME = _require2.SET_VALUE_AT_TIME;
    var _require3 = require_AudioParamEvent();
    var LINEAR_RAMP_TO_VALUE_AT_TIME = _require3.LINEAR_RAMP_TO_VALUE_AT_TIME;
    var _require4 = require_AudioParamEvent();
    var EXPONENTIAL_RAMP_TO_VALUE_AT_TIME = _require4.EXPONENTIAL_RAMP_TO_VALUE_AT_TIME;
    var _require5 = require_AudioParamEvent();
    var SET_TARGET_AT_TIME = _require5.SET_TARGET_AT_TIME;
    var _require6 = require_AudioParamEvent();
    var SET_VALUE_CURVE_AT_TIME = _require6.SET_VALUE_CURVE_AT_TIME;
    var AudioParamDSP = {
      dspInit: function dspInit() {
        this._prevValue = NaN;
        this._hasSampleAccurateValues = false;
        this._currentEventIndex = -1;
        this._quantumStartFrame = -1;
        this._remainSamples = 0;
        this._schedParams = {};
      },
      dspProcess: function dspProcess() {
        var input = this.inputs[0];
        var inputBus = input.bus;
        input.pull();
        var hasEvents = !!this._timeline.length;
        var hasInput = !inputBus.isSilent;
        var algorithm = hasEvents * 2 + hasInput;
        switch (algorithm) {
          case 0:
            return this.dspStaticValue();
          case 1:
            return this.dspInputAndOffset(inputBus);
          case 2:
            return this.dspEvents();
          case 3:
            return this.dspEventsAndInput(inputBus);
          default:
        }
      },
      dspStaticValue: function dspStaticValue() {
        var value = this._value;
        if (value !== this._prevValue) {
          if (value === 0) {
            this.outputBus.zeros();
          } else {
            fill(this.outputBus.getMutableData()[0], value);
          }
          this._prevValue = value;
        }
        this._hasSampleAccurateValues = false;
      },
      dspInputAndOffset: function dspInputAndOffset(inputBus) {
        var blockSize = this.blockSize;
        var outputBus = this.outputBus;
        var output = outputBus.getMutableData()[0];
        var input = inputBus.getChannelData()[0];
        var value = this._value;
        output.set(input);
        if (value !== 0) {
          for (var i = 0; i < blockSize; i++) {
            output[i] += value;
          }
        }
        this._prevValue = NaN;
        this._hasSampleAccurateValues = true;
      },
      dspEvents: function dspEvents() {
        var outputBus = this.outputBus;
        var output = outputBus.getMutableData()[0];
        this.dspValuesForTimeRange(output);
        this._prevValue = NaN;
        this._hasSampleAccurateValues = true;
      },
      dspEventsAndInput: function dspEventsAndInput(inputBus) {
        var blockSize = this.blockSize;
        var outputBus = this.outputBus;
        var output = outputBus.getMutableData()[0];
        var input = inputBus.getChannelData()[0];
        this.dspValuesForTimeRange(output);
        for (var i = 0; i < blockSize; i++) {
          output[i] += input[i];
        }
        this._prevValue = NaN;
        this._hasSampleAccurateValues = true;
      },
      dspValuesForTimeRange: function dspValuesForTimeRange(output) {
        var blockSize = this.blockSize;
        var quantumStartFrame = this.context.currentSampleFrame;
        var quantumEndFrame = quantumStartFrame + blockSize;
        var sampleRate = this.sampleRate;
        var timeline = this._timeline;
        var value = this._value;
        var writeIndex = 0;
        if (this._currentEventIndex === -1) {
          var firstEventStartFrame = timeline[0].startFrame;
          if (quantumEndFrame <= firstEventStartFrame) {
            for (var i = 0; i < blockSize; i++) {
              output[i] = value;
            }
            this._hasSampleAccurateValues = false;
            return;
          }
          for (var _i = 0, imax = firstEventStartFrame - quantumStartFrame; _i < imax; _i++) {
            output[writeIndex++] = value;
          }
          this._currentEventIndex = 0;
        }
        this._hasSampleAccurateValues = true;
        var remainSamples = this._quantumStartFrame === quantumStartFrame ? this._remainSamples : 0;
        var schedParams = this._schedParams;
        if (remainSamples === Infinity && this._currentEventIndex + 1 !== timeline.length) {
          remainSamples = timeline[this._currentEventIndex + 1].startFrame - quantumStartFrame;
        }
        while (writeIndex < blockSize && this._currentEventIndex < timeline.length) {
          var eventItem = timeline[this._currentEventIndex];
          var startFrame = eventItem.startFrame;
          var endFrame = eventItem.endFrame;
          if (endFrame < quantumStartFrame || startFrame === endFrame) {
            remainSamples = 0;
            this._currentEventIndex += 1;
            continue;
          }
          if (remainSamples <= 0) {
            var processedSamples = Math.max(0, quantumStartFrame - startFrame);
            switch (eventItem.type) {
              case SET_VALUE_AT_TIME:
                {
                  value = eventItem.startValue;
                  schedParams = { type: SET_VALUE_AT_TIME };
                }
                break;
              case LINEAR_RAMP_TO_VALUE_AT_TIME:
                {
                  var valueRange = eventItem.endValue - eventItem.startValue;
                  var frameRange = eventItem.endFrame - eventItem.startFrame;
                  var grow = valueRange / frameRange;
                  if (grow) {
                    value = eventItem.startValue + processedSamples * grow;
                    schedParams = { type: LINEAR_RAMP_TO_VALUE_AT_TIME, grow };
                  } else {
                    value = eventItem.startValue;
                    schedParams = { type: SET_VALUE_AT_TIME };
                  }
                }
                break;
              case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
                {
                  var valueRatio = eventItem.endValue / eventItem.startValue;
                  var _frameRange = eventItem.endFrame - eventItem.startFrame;
                  var _grow = Math.pow(valueRatio, 1 / _frameRange);
                  if (_grow) {
                    value = eventItem.startValue * Math.pow(_grow, processedSamples);
                    schedParams = { type: EXPONENTIAL_RAMP_TO_VALUE_AT_TIME, grow: _grow };
                  } else {
                    value = eventItem.startValue;
                    schedParams = { type: SET_VALUE_AT_TIME };
                  }
                }
                break;
              case SET_TARGET_AT_TIME:
                {
                  var target = Math.fround(eventItem.args[0]);
                  var timeConstant = eventItem.args[2];
                  var discreteTimeConstant = 1 - Math.exp(-1 / (sampleRate * timeConstant));
                  var time = (quantumStartFrame + writeIndex) / sampleRate;
                  value = AudioParamUtils.computeValueAtTime(timeline, time, this._userValue);
                  if (discreteTimeConstant !== 1) {
                    schedParams = { type: SET_TARGET_AT_TIME, target, discreteTimeConstant };
                  } else {
                    schedParams = { type: SET_VALUE_AT_TIME };
                  }
                }
                break;
              case SET_VALUE_CURVE_AT_TIME:
                {
                  var curve = eventItem.args[0];
                  schedParams = { type: SET_VALUE_CURVE_AT_TIME, curve, startFrame, endFrame };
                }
                break;
            }
            remainSamples = endFrame - startFrame - processedSamples;
          }
          var fillFrames = Math.min(blockSize - writeIndex, remainSamples);
          switch (schedParams.type) {
            case SET_VALUE_AT_TIME:
              {
                for (var _i2 = 0; _i2 < fillFrames; _i2++) {
                  output[writeIndex++] = value;
                }
              }
              break;
            case LINEAR_RAMP_TO_VALUE_AT_TIME:
              {
                for (var _i3 = 0; _i3 < fillFrames; _i3++) {
                  output[writeIndex++] = value;
                  value += schedParams.grow;
                }
              }
              break;
            case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
              {
                for (var _i4 = 0; _i4 < fillFrames; _i4++) {
                  output[writeIndex++] = value;
                  value *= schedParams.grow;
                }
              }
              break;
            case SET_TARGET_AT_TIME:
              {
                for (var _i5 = 0; _i5 < fillFrames; _i5++) {
                  output[writeIndex++] = value;
                  value += (schedParams.target - value) * schedParams.discreteTimeConstant;
                }
              }
              break;
            case SET_VALUE_CURVE_AT_TIME:
              {
                var _curve = schedParams.curve;
                var schedRange = schedParams.endFrame - schedParams.startFrame;
                var schedStartFrame = schedParams.startFrame;
                for (var _i6 = 0; _i6 < fillFrames; _i6++) {
                  var xx = (quantumStartFrame + writeIndex - schedStartFrame) / schedRange;
                  var ix = xx * (_curve.length - 1);
                  var i0 = ix | 0;
                  var i1 = i0 + 1;
                  value = _curve[i0] + ix % 1 * (_curve[i1] - _curve[i0]);
                  output[writeIndex++] = value;
                }
                if (remainSamples === fillFrames) {
                  value = _curve[_curve.length - 1];
                }
              }
              break;
          }
          remainSamples -= fillFrames;
          if (remainSamples === 0) {
            this._currentEventIndex += 1;
          }
        }
        while (writeIndex < blockSize) {
          output[writeIndex++] = value;
        }
        this._value = value;
        this._schedParams = schedParams;
        this._remainSamples = remainSamples;
        this._quantumStartFrame = quantumEndFrame;
      }
    };
    module.exports = AudioParamDSP;
  }
});

// node_modules/web-audio-engine/lib/constants/AudioParamRate.js
var require_AudioParamRate = __commonJS({
  "node_modules/web-audio-engine/lib/constants/AudioParamRate.js"(exports, module) {
    "use strict";
    module.exports = {
      CONTROL_RATE: "control",
      AUDIO_RATE: "audio"
    };
  }
});

// node_modules/web-audio-engine/lib/impl/AudioParam.js
var require_AudioParam2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/AudioParam.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var AudioNodeInput = require_AudioNodeInput();
    var AudioBus = require_AudioBus();
    var AudioParamDSP = require_AudioParam();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_utils();
    var toNumber = _require2.toNumber;
    var _require3 = require_ChannelCountMode();
    var EXPLICIT = _require3.EXPLICIT;
    var _require4 = require_AudioParamRate();
    var CONTROL_RATE = _require4.CONTROL_RATE;
    var _require5 = require_AudioParamEvent();
    var SET_VALUE_AT_TIME = _require5.SET_VALUE_AT_TIME;
    var _require6 = require_AudioParamEvent();
    var LINEAR_RAMP_TO_VALUE_AT_TIME = _require6.LINEAR_RAMP_TO_VALUE_AT_TIME;
    var _require7 = require_AudioParamEvent();
    var EXPONENTIAL_RAMP_TO_VALUE_AT_TIME = _require7.EXPONENTIAL_RAMP_TO_VALUE_AT_TIME;
    var _require8 = require_AudioParamEvent();
    var SET_TARGET_AT_TIME = _require8.SET_TARGET_AT_TIME;
    var _require9 = require_AudioParamEvent();
    var SET_VALUE_CURVE_AT_TIME = _require9.SET_VALUE_CURVE_AT_TIME;
    var AudioParam = (function() {
      function AudioParam2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, AudioParam2);
        var rate = defaults(opts.rate, CONTROL_RATE);
        var defaultValue = defaults(opts.defaultValue, 0);
        this.context = context;
        this.blockSize = context.blockSize;
        this.sampleRate = context.sampleRate;
        this.inputs = [new AudioNodeInput({
          node: this,
          index: 0,
          numberOfChannels: 1,
          channelCount: 1,
          channelCountMode: EXPLICIT
        })];
        this.outputBus = new AudioBus(1, this.blockSize, this.sampleRate);
        this._rate = rate;
        this._defaultValue = toNumber(defaultValue);
        this._value = this._defaultValue;
        this._userValue = this._value;
        this._timeline = [];
        this.dspInit(this._rate);
      }
      _createClass(AudioParam2, [{
        key: "getValue",
        value: function getValue() {
          return this._value;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setValue",
        value: function setValue(value) {
          this._value = this._userValue = toNumber(value);
        }
        /**
         * @return {number}
         */
      }, {
        key: "getDefaultValue",
        value: function getDefaultValue() {
          return this._defaultValue;
        }
        /**
         * @param {number} value
         * @param {number} startTime
         */
      }, {
        key: "setValueAtTime",
        value: function setValueAtTime(value, startTime) {
          value = toNumber(value);
          startTime = Math.max(0, toNumber(startTime));
          var eventItem = {
            type: SET_VALUE_AT_TIME,
            time: startTime,
            args: [value, startTime],
            startFrame: Math.round(startTime * this.sampleRate),
            endFrame: Infinity,
            startValue: value,
            endValue: value
          };
          var index = this.insertEvent(eventItem);
          var prevEventItem = this._timeline[index - 1];
          var nextEventItem = this._timeline[index + 1];
          if (prevEventItem) {
            switch (prevEventItem.type) {
              case SET_VALUE_AT_TIME:
              case SET_TARGET_AT_TIME:
                prevEventItem.endFrame = eventItem.startFrame;
                break;
            }
          }
          if (nextEventItem) {
            switch (nextEventItem.type) {
              case LINEAR_RAMP_TO_VALUE_AT_TIME:
              case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
                nextEventItem.startFrame = eventItem.startFrame;
                nextEventItem.startValue = eventItem.startValue;
                break;
            }
            eventItem.endFrame = nextEventItem.startFrame;
          }
          if (index <= this._currentEventIndex) {
            this._currentEventIndex = index;
            this._remainSamples = 0;
          }
        }
        /**
         * @param {number} value
         * @param {number} endTime
         */
      }, {
        key: "linearRampToValueAtTime",
        value: function linearRampToValueAtTime(value, endTime) {
          value = toNumber(value);
          endTime = Math.max(0, toNumber(endTime));
          var eventItem = {
            type: LINEAR_RAMP_TO_VALUE_AT_TIME,
            time: endTime,
            args: [value, endTime],
            startFrame: 0,
            endFrame: Math.round(endTime * this.sampleRate),
            startValue: this._defaultValue,
            endValue: value
          };
          var index = this.insertEvent(eventItem);
          var prevEventItem = this._timeline[index - 1];
          var nextEventItem = this._timeline[index + 1];
          if (prevEventItem) {
            switch (prevEventItem.type) {
              case SET_VALUE_AT_TIME:
              case SET_TARGET_AT_TIME:
                eventItem.startFrame = prevEventItem.startFrame;
                eventItem.startValue = prevEventItem.startValue;
                prevEventItem.endFrame = eventItem.startFrame;
                break;
              case LINEAR_RAMP_TO_VALUE_AT_TIME:
              case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
              case SET_VALUE_CURVE_AT_TIME:
                eventItem.startFrame = prevEventItem.endFrame;
                eventItem.startValue = prevEventItem.endValue;
                break;
            }
          }
          if (nextEventItem) {
            switch (nextEventItem.type) {
              case LINEAR_RAMP_TO_VALUE_AT_TIME:
              case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
                nextEventItem.startFrame = eventItem.endFrame;
                nextEventItem.startValue = eventItem.endValue;
                break;
            }
          }
          if (index <= this._currentEventIndex) {
            this._currentEventIndex = index;
            this._remainSamples = 0;
          }
        }
        /**
         * @param {number} value
         * @param {number} endTime
         */
      }, {
        key: "exponentialRampToValueAtTime",
        value: function exponentialRampToValueAtTime(value, endTime) {
          value = Math.max(1e-6, toNumber(value));
          endTime = Math.max(0, toNumber(endTime));
          var eventItem = {
            type: EXPONENTIAL_RAMP_TO_VALUE_AT_TIME,
            time: endTime,
            args: [value, endTime],
            startFrame: 0,
            endFrame: Math.round(endTime * this.sampleRate),
            startValue: Math.max(1e-6, this._defaultValue),
            endValue: value
          };
          var index = this.insertEvent(eventItem);
          var prevEventItem = this._timeline[index - 1];
          var nextEventItem = this._timeline[index + 1];
          if (prevEventItem) {
            switch (prevEventItem.type) {
              case SET_VALUE_AT_TIME:
              case SET_TARGET_AT_TIME:
                eventItem.startFrame = prevEventItem.startFrame;
                eventItem.startValue = prevEventItem.startValue;
                prevEventItem.endFrame = eventItem.startFrame;
                break;
              case LINEAR_RAMP_TO_VALUE_AT_TIME:
              case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
              case SET_VALUE_CURVE_AT_TIME:
                eventItem.startFrame = prevEventItem.endFrame;
                eventItem.startValue = prevEventItem.endValue;
                break;
            }
          }
          if (nextEventItem) {
            switch (nextEventItem.type) {
              case LINEAR_RAMP_TO_VALUE_AT_TIME:
              case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
                nextEventItem.startFrame = eventItem.endFrame;
                nextEventItem.startValue = eventItem.endValue;
                break;
            }
          }
          if (index <= this._currentEventIndex) {
            this._currentEventIndex = index;
            this._remainSamples = 0;
          }
        }
        /**
         * @param {number} target
         * @param {number} startTime
         * @param {number} timeConstant
         */
      }, {
        key: "setTargetAtTime",
        value: function setTargetAtTime(target, startTime, timeConstant) {
          target = toNumber(target);
          startTime = Math.max(0, toNumber(startTime));
          timeConstant = Math.max(0, toNumber(timeConstant));
          var eventItem = {
            type: SET_TARGET_AT_TIME,
            time: startTime,
            args: [target, startTime, timeConstant],
            startFrame: Math.round(startTime * this.sampleRate),
            endFrame: Infinity,
            startValue: 0,
            endValue: target
          };
          var index = this.insertEvent(eventItem);
          var prevEventItem = this._timeline[index - 1];
          var nextEventItem = this._timeline[index + 1];
          if (prevEventItem) {
            switch (prevEventItem.type) {
              case SET_VALUE_AT_TIME:
                eventItem.startValue = prevEventItem.endValue;
                prevEventItem.endFrame = eventItem.startFrame;
                break;
              case SET_TARGET_AT_TIME:
                eventItem.startValue = 0;
                prevEventItem.endFrame = eventItem.startFrame;
                break;
              case LINEAR_RAMP_TO_VALUE_AT_TIME:
              case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
              case SET_VALUE_CURVE_AT_TIME:
                eventItem.startValue = prevEventItem.endValue;
                break;
            }
          }
          if (nextEventItem) {
            switch (nextEventItem.type) {
              case LINEAR_RAMP_TO_VALUE_AT_TIME:
              case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
                nextEventItem.startFrame = eventItem.startFrame;
                nextEventItem.startValue = eventItem.startValue;
                break;
            }
            eventItem.endFrame = nextEventItem.startFrame;
          }
          if (index <= this._currentEventIndex) {
            this._currentEventIndex = index;
            this._remainSamples = 0;
          }
        }
        /**
         * @param {Float32Array[]} values
         * @param {number}         startTime
         * @param {number}         duration
         */
      }, {
        key: "setValueCurveAtTime",
        value: function setValueCurveAtTime(values, startTime, duration) {
          startTime = Math.max(0, toNumber(startTime));
          duration = Math.max(0, toNumber(duration));
          if (values.length === 0 || duration === 0) {
            return;
          }
          var eventItem = {
            type: SET_VALUE_CURVE_AT_TIME,
            time: startTime,
            args: [values, startTime, duration],
            startFrame: Math.round(startTime * this.sampleRate),
            endFrame: Math.round((startTime + duration) * this.sampleRate),
            startValue: values[0],
            endValue: values[values.length - 1]
          };
          var index = this.insertEvent(eventItem);
          var prevEventItem = this._timeline[index - 1];
          var nextEventItem = this._timeline[index + 1];
          if (prevEventItem) {
            switch (prevEventItem.type) {
              case SET_VALUE_AT_TIME:
              case SET_TARGET_AT_TIME:
                prevEventItem.endFrame = eventItem.startFrame;
                break;
            }
          }
          if (nextEventItem) {
            switch (nextEventItem.type) {
              case LINEAR_RAMP_TO_VALUE_AT_TIME:
              case EXPONENTIAL_RAMP_TO_VALUE_AT_TIME:
                nextEventItem.startFrame = eventItem.startFrame;
                nextEventItem.startValue = eventItem.endValue;
                break;
            }
          }
          if (index <= this._currentEventIndex) {
            this._currentEventIndex = index;
            this._remainSamples = 0;
          }
        }
        /**
         * @param {number} startTime
         */
      }, {
        key: "cancelScheduledValues",
        value: function cancelScheduledValues(startTime) {
          startTime = Math.max(0, toNumber(startTime));
          this._timeline = this._timeline.filter(function(eventItem) {
            return eventItem.time < startTime;
          });
          var index = this._timeline.length - 1;
          var lastEventItem = this._timeline[index];
          if (lastEventItem) {
            switch (lastEventItem.type) {
              case SET_VALUE_AT_TIME:
              case SET_TARGET_AT_TIME:
                lastEventItem.endFrame = Infinity;
                break;
            }
          }
          if (index <= this._currentEventIndex) {
            this._currentEventIndex = index;
            this._remainSamples = 0;
          }
        }
        /**
         * @return {string}
         */
      }, {
        key: "getRate",
        value: function getRate() {
          return this._rate;
        }
        /**
         * @return {boolean}
         */
      }, {
        key: "hasSampleAccurateValues",
        value: function hasSampleAccurateValues() {
          return this._hasSampleAccurateValues;
        }
        /**
         * @return {Float32Array}
         */
      }, {
        key: "getSampleAccurateValues",
        value: function getSampleAccurateValues() {
          return this.outputBus.getChannelData()[0];
        }
        /**
         *
         */
      }, {
        key: "enableOutputsIfNecessary",
        value: function enableOutputsIfNecessary() {
        }
        /**
         *
         */
      }, {
        key: "disableOutputsIfNecessary",
        value: function disableOutputsIfNecessary() {
        }
        /**
         * @return {object[]}
         */
      }, {
        key: "getTimeline",
        value: function getTimeline() {
          return this._timeline;
        }
        /**
         * @return {object[]}
         */
      }, {
        key: "getEvents",
        value: function getEvents() {
          return this._timeline.map(function(event) {
            return { type: event.type, time: event.time, args: event.args };
          });
        }
        /**
         * @param {object}
         * @return {number}
         */
      }, {
        key: "insertEvent",
        value: function insertEvent(eventItem) {
          var time = eventItem.time;
          var timeline = this._timeline;
          if (timeline.length === 0 || timeline[timeline.length - 1].time < time) {
            timeline.push(eventItem);
            return timeline.length - 1;
          }
          var pos = 0;
          var replace = 0;
          while (pos < timeline.length) {
            if (timeline[pos].time === time && timeline[pos].type === eventItem.type) {
              replace = 1;
              break;
            }
            if (time < timeline[pos].time) {
              break;
            }
            pos += 1;
          }
          timeline.splice(pos, replace, eventItem);
          return pos;
        }
      }]);
      return AudioParam2;
    })();
    Object.assign(AudioParam.prototype, AudioParamDSP);
    module.exports = AudioParam;
  }
});

// node_modules/web-audio-engine/lib/impl/AudioNode.js
var require_AudioNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/AudioNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var EventTarget = require_EventTarget();
    var AudioNodeInput = require_AudioNodeInput();
    var AudioNodeOutput = require_AudioNodeOutput();
    var AudioParam = require_AudioParam2();
    var _require = require_utils();
    var defaults = _require.defaults;
    var clamp2 = _require.clamp;
    var _require2 = require_utils();
    var toNumber = _require2.toNumber;
    var _require3 = require_constants();
    var MIN_NUMBER_OF_CHANNELS = _require3.MIN_NUMBER_OF_CHANNELS;
    var MAX_NUMBER_OF_CHANNELS = _require3.MAX_NUMBER_OF_CHANNELS;
    var _require4 = require_ChannelCountMode();
    var MAX = _require4.MAX;
    var CLAMPED_MAX = _require4.CLAMPED_MAX;
    var EXPLICIT = _require4.EXPLICIT;
    var _require5 = require_ChannelInterpretation();
    var DISCRETE = _require5.DISCRETE;
    var SPEAKERS = _require5.SPEAKERS;
    var AudioNode = (function(_EventTarget) {
      _inherits(AudioNode2, _EventTarget);
      function AudioNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        var config = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
        _classCallCheck(this, AudioNode2);
        var inputs = defaults(config.inputs, []);
        var outputs = defaults(config.outputs, []);
        var channelCount = defaults(config.channelCount, 1);
        var channelCountMode = defaults(config.channelCountMode, MAX);
        var channelInterpretation = SPEAKERS;
        var allowedMinChannelCount = defaults(config.allowedMinChannelCount, MIN_NUMBER_OF_CHANNELS);
        var allowedMaxChannelCount = defaults(config.allowedMaxChannelCount, MAX_NUMBER_OF_CHANNELS);
        var allowedChannelCountMode = defaults(config.allowedChannelCountMode, [MAX, CLAMPED_MAX, EXPLICIT]);
        var allowedChannelInterpretation = defaults(config.allowedChannelInterpretation, [DISCRETE, SPEAKERS]);
        var _this = _possibleConstructorReturn(this, (AudioNode2.__proto__ || Object.getPrototypeOf(AudioNode2)).call(this));
        _this.context = context;
        _this.blockSize = context.blockSize;
        _this.sampleRate = context.sampleRate;
        _this.inputs = [];
        _this.outputs = [];
        _this.channelCount = channelCount;
        _this.channelCountMode = channelCountMode;
        _this.channelInterpretation = channelInterpretation;
        _this.allowedMinChannelCount = allowedMinChannelCount;
        _this.allowedMaxChannelCount = allowedMaxChannelCount;
        _this.allowedChannelCountMode = allowedChannelCountMode;
        _this.allowedChannelInterpretation = allowedChannelInterpretation;
        _this.currentSampleFrame = -1;
        _this._params = [];
        _this._enabled = false;
        _this._suicideAtSampleFrame = Infinity;
        inputs.forEach(function(numberOfChannels) {
          _this.addInput(numberOfChannels, channelCount, channelCountMode);
        });
        outputs.forEach(function(numberOfChannels) {
          _this.addOutput(numberOfChannels);
        });
        if (typeof opts.channelCount === "number") {
          _this.setChannelCount(opts.channelCount);
        }
        if (typeof opts.channelCountMode === "string") {
          _this.setChannelCountMode(opts.channelCountMode);
        }
        if (typeof opts.channelInterpretation === "string") {
          _this.setChannelInterpretation(opts.channelInterpretation);
        }
        return _this;
      }
      _createClass(AudioNode2, [{
        key: "getNumberOfInputs",
        value: function getNumberOfInputs() {
          return this.inputs.length;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getNumberOfOutputs",
        value: function getNumberOfOutputs() {
          return this.outputs.length;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getChannelCount",
        value: function getChannelCount() {
          return this.channelCount;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setChannelCount",
        value: function setChannelCount(value) {
          value = toNumber(value);
          var channelCount = clamp2(value, this.allowedMinChannelCount, this.allowedMaxChannelCount);
          if (channelCount !== this.channelCount) {
            this.channelCount = channelCount;
            this.inputs.forEach(function(input) {
              input.setChannelCount(value);
            });
          }
        }
        /**
         * @return {string}
         */
      }, {
        key: "getChannelCountMode",
        value: function getChannelCountMode() {
          return this.channelCountMode;
        }
        /**
         * @param {string} value
         */
      }, {
        key: "setChannelCountMode",
        value: function setChannelCountMode(value) {
          if (this.allowedChannelCountMode.indexOf(value) !== -1) {
            if (value !== this.channelCountMode) {
              this.channelCountMode = value;
              this.inputs.forEach(function(input) {
                input.setChannelCountMode(value);
              });
            }
          }
        }
        /**
         * @return {string}
         */
      }, {
        key: "getChannelInterpretation",
        value: function getChannelInterpretation() {
          return this.channelInterpretation;
        }
        /**
         * @param {string} value
         */
      }, {
        key: "setChannelInterpretation",
        value: function setChannelInterpretation(value) {
          if (this.allowedChannelInterpretation.indexOf(value) !== -1) {
            if (value !== this.channelInterpretation) {
              this.channelInterpretation = value;
              this.inputs.forEach(function(input) {
                input.setChannelInterpretation(value);
              });
            }
          }
        }
        /**
         * @param {AudioNode|AudioParam} destination
         * @param {number}               output
         * @param {number}               input
         */
      }, {
        key: "connect",
        value: function connect(destination, output, input) {
          this.outputs[output | 0].connect(destination, input | 0);
        }
        /**
         *
         */
      }, {
        key: "disconnect",
        value: function disconnect() {
          if (arguments.length === 0) {
            return this.disconnectAll();
          }
          if (typeof (arguments.length <= 0 ? void 0 : arguments[0]) === "number") {
            return this.disconnectAllFromOutput((arguments.length <= 0 ? void 0 : arguments[0]) | 0);
          }
          if (arguments.length === 1) {
            return this.disconnectIfConnected(arguments.length <= 0 ? void 0 : arguments[0]);
          }
          return this.disconnectFromOutputIfConnected((arguments.length <= 1 ? void 0 : arguments[1]) | 0, arguments.length <= 0 ? void 0 : arguments[0], (arguments.length <= 2 ? void 0 : arguments[2]) | 0);
        }
        /**
         * @param {number} numberOfChannels
         * @param {number} channelCount
         * @param {string} channelCountMode
         * @return {AudioNodeInput}
         */
      }, {
        key: "addInput",
        value: function addInput(numberOfChannels, channelCount, channelCountMode) {
          var node = this;
          var index = this.inputs.length;
          var input = new AudioNodeInput({ node, index, numberOfChannels, channelCount, channelCountMode });
          this.inputs.push(input);
          return input;
        }
        /**
         * @param {number} numberOfChannels
         * @return {AudioNodeOutput}
         */
      }, {
        key: "addOutput",
        value: function addOutput(numberOfChannels) {
          var node = this;
          var index = this.outputs.length;
          var output = new AudioNodeOutput({ node, index, numberOfChannels });
          this.outputs.push(output);
          return output;
        }
        /**
         * @param {string} rate - [ "audio", "control" ]
         * @param {number} defaultValue
         * @return {AudioParam}
         */
      }, {
        key: "addParam",
        value: function addParam(rate, defaultValue) {
          var param = new AudioParam(this.context, { rate, defaultValue });
          this._params.push(param);
          return param;
        }
        /**
         * @return {boolean}
         */
      }, {
        key: "isEnabled",
        value: function isEnabled() {
          return this._enabled;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getTailTime",
        value: function getTailTime() {
          return 0;
        }
        /**
         *
         */
      }, {
        key: "enableOutputsIfNecessary",
        value: function enableOutputsIfNecessary() {
          if (!this._enabled) {
            this._suicideAtSampleFrame = Infinity;
            this._enabled = true;
            this.outputs.forEach(function(output) {
              output.enable();
            });
          }
        }
        /**
         *
         */
      }, {
        key: "disableOutputsIfNecessary",
        value: function disableOutputsIfNecessary() {
          var currentTime = this.context.currentTime;
          var disableAtTime = currentTime + this.getTailTime();
          if (disableAtTime === currentTime) {
            this._disableOutputsIfNecessary();
          } else if (disableAtTime !== Infinity) {
            this._suicideAtSampleFrame = Math.round(disableAtTime * this.sampleRate);
          }
        }
        /**
         * @private
         */
      }, {
        key: "_disableOutputsIfNecessary",
        value: function _disableOutputsIfNecessary() {
          if (this._enabled) {
            this._enabled = false;
            this.outputs.forEach(function(output) {
              output.disable();
            });
          }
        }
        /**
         *
         */
      }, {
        key: "channelDidUpdate",
        value: function channelDidUpdate() {
        }
        /**
         *
         */
      }, {
        key: "disconnectAll",
        value: function disconnectAll() {
          this.outputs.forEach(function(output) {
            output.disconnect();
          });
        }
        /**
         * @param {number} output
         */
      }, {
        key: "disconnectAllFromOutput",
        value: function disconnectAllFromOutput(output) {
          this.outputs[output | 0].disconnect();
        }
        /**
         * @param {AudioNode|AudioParam} destination
         */
      }, {
        key: "disconnectIfConnected",
        value: function disconnectIfConnected(destination) {
          this.outputs.forEach(function(output) {
            output.disconnect(destination);
          });
        }
        /**
         * @param {number} output
         * @param {AudioNode|AudioParam} destination
         * @param {number} output
         */
      }, {
        key: "disconnectFromOutputIfConnected",
        value: function disconnectFromOutputIfConnected(output, destination, input) {
          this.outputs[output | 0].disconnect(destination, input | 0);
        }
        /**
         *
         */
      }, {
        key: "processIfNecessary",
        value: function processIfNecessary() {
          var _this2 = this;
          if (this.context.currentSampleFrame <= this.currentSampleFrame) {
            return;
          }
          this.currentSampleFrame = this.context.currentSampleFrame;
          if (this._suicideAtSampleFrame <= this.currentSampleFrame) {
            var outputs = this.outputs;
            for (var i = 0, imax = outputs.length; i < imax; i++) {
              outputs[i].zeros();
            }
            this.context.addPostProcess(function() {
              _this2._disableOutputsIfNecessary();
            });
            return;
          }
          var inputs = this.inputs;
          for (var _i = 0, _imax = inputs.length; _i < _imax; _i++) {
            inputs[_i].pull();
          }
          var params = this._params;
          for (var _i2 = 0, _imax2 = params.length; _i2 < _imax2; _i2++) {
            params[_i2].dspProcess();
          }
          this.dspProcess();
        }
      }, {
        key: "dspInit",
        value: function dspInit() {
        }
      }, {
        key: "dspProcess",
        value: function dspProcess() {
        }
      }]);
      return AudioNode2;
    })(EventTarget);
    module.exports = AudioNode;
  }
});

// node_modules/fourier-transform/index.js
var require_fourier_transform = __commonJS({
  "node_modules/fourier-transform/index.js"(exports, module) {
    "use strict";
    module.exports = function rfft(input, spectrum) {
      if (!input) throw Error("Input waveform is not provided, pass input array.");
      var N = input.length;
      var k = Math.floor(Math.log(N) / Math.LN2);
      if (Math.pow(2, k) !== N) throw Error("Invalid array size, must be a power of 2.");
      if (!spectrum) spectrum = new Array(N / 2);
      var n = N, x = new Array(N), TWO_PI = 2 * Math.PI, sqrt = Math.sqrt, i = n >>> 1, bSi = 2 / n, n2, n4, n8, nn, t1, t2, t3, t4, i1, i2, i3, i4, i5, i6, i7, i8, st1, cc1, ss1, cc3, ss3, e, a, rval, ival, mag;
      reverseBinPermute(N, x, input);
      for (var ix = 0, id = 4; ix < n; id *= 4) {
        for (var i0 = ix; i0 < n; i0 += id) {
          st1 = x[i0] - x[i0 + 1];
          x[i0] += x[i0 + 1];
          x[i0 + 1] = st1;
        }
        ix = 2 * (id - 1);
      }
      n2 = 2;
      nn = n >>> 1;
      while (nn = nn >>> 1) {
        ix = 0;
        n2 = n2 << 1;
        id = n2 << 1;
        n4 = n2 >>> 2;
        n8 = n2 >>> 3;
        do {
          if (n4 !== 1) {
            for (i0 = ix; i0 < n; i0 += id) {
              i1 = i0;
              i2 = i1 + n4;
              i3 = i2 + n4;
              i4 = i3 + n4;
              t1 = x[i3] + x[i4];
              x[i4] -= x[i3];
              x[i3] = x[i1] - t1;
              x[i1] += t1;
              i1 += n8;
              i2 += n8;
              i3 += n8;
              i4 += n8;
              t1 = x[i3] + x[i4];
              t2 = x[i3] - x[i4];
              t1 = -t1 * Math.SQRT1_2;
              t2 *= Math.SQRT1_2;
              st1 = x[i2];
              x[i4] = t1 + st1;
              x[i3] = t1 - st1;
              x[i2] = x[i1] - t2;
              x[i1] += t2;
            }
          } else {
            for (i0 = ix; i0 < n; i0 += id) {
              i1 = i0;
              i2 = i1 + n4;
              i3 = i2 + n4;
              i4 = i3 + n4;
              t1 = x[i3] + x[i4];
              x[i4] -= x[i3];
              x[i3] = x[i1] - t1;
              x[i1] += t1;
            }
          }
          ix = (id << 1) - n2;
          id = id << 2;
        } while (ix < n);
        e = TWO_PI / n2;
        for (var j = 1; j < n8; j++) {
          a = j * e;
          ss1 = Math.sin(a);
          cc1 = Math.cos(a);
          cc3 = 4 * cc1 * (cc1 * cc1 - 0.75);
          ss3 = 4 * ss1 * (0.75 - ss1 * ss1);
          ix = 0;
          id = n2 << 1;
          do {
            for (i0 = ix; i0 < n; i0 += id) {
              i1 = i0 + j;
              i2 = i1 + n4;
              i3 = i2 + n4;
              i4 = i3 + n4;
              i5 = i0 + n4 - j;
              i6 = i5 + n4;
              i7 = i6 + n4;
              i8 = i7 + n4;
              t2 = x[i7] * cc1 - x[i3] * ss1;
              t1 = x[i7] * ss1 + x[i3] * cc1;
              t4 = x[i8] * cc3 - x[i4] * ss3;
              t3 = x[i8] * ss3 + x[i4] * cc3;
              st1 = t2 - t4;
              t2 += t4;
              t4 = st1;
              x[i8] = t2 + x[i6];
              x[i3] = t2 - x[i6];
              st1 = t3 - t1;
              t1 += t3;
              t3 = st1;
              x[i4] = t3 + x[i2];
              x[i7] = t3 - x[i2];
              x[i6] = x[i1] - t1;
              x[i1] += t1;
              x[i2] = t4 + x[i5];
              x[i5] -= t4;
            }
            ix = (id << 1) - n2;
            id = id << 2;
          } while (ix < n);
        }
      }
      while (--i) {
        rval = x[i];
        ival = x[n - i - 1];
        mag = bSi * sqrt(rval * rval + ival * ival);
        spectrum[i] = mag;
      }
      spectrum[0] = Math.abs(bSi * x[0]);
      return spectrum;
    };
    function reverseBinPermute(N, dest, source) {
      var halfSize = N >>> 1, nm1 = N - 1, i = 1, r = 0, h;
      dest[0] = source[0];
      do {
        r += halfSize;
        dest[i] = source[r];
        dest[r] = source[i];
        i++;
        h = halfSize << 1;
        while (h = h >> 1, !((r ^= h) & h)) {
        }
        if (r >= i) {
          dest[i] = source[r];
          dest[r] = source[i];
          dest[nm1 - i] = source[nm1 - r];
          dest[nm1 - r] = source[nm1 - i];
        }
        i++;
      } while (i < halfSize);
      dest[nm1] = source[nm1];
    }
  }
});

// node_modules/scijs-window-functions/blackman.js
var require_blackman = __commonJS({
  "node_modules/scijs-window-functions/blackman.js"(exports, module) {
    "use strict";
    function blackman(i, N) {
      var a0 = 0.42, a1 = 0.5, a2 = 0.08, f = 6.283185307179586 * i / (N - 1);
      return a0 - a1 * Math.cos(f) + a2 * Math.cos(2 * f);
    }
    module.exports = blackman;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/AnalyserNode.js
var require_AnalyserNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/AnalyserNode.js"(exports, module) {
    "use strict";
    var fft = require_fourier_transform();
    var blackman = require_blackman();
    var AudioBus = require_AudioBus();
    var _require = require_utils();
    var toDecibel = _require.toDecibel;
    var normalize = _require.normalize;
    var MAX_FFT_SIZE = 32768;
    var AnalyserNodeDSP = {
      dspInit: function dspInit(sampleRate) {
        this._timeDomainBuffer = [];
        this._analyserBus = new AudioBus(1, MAX_FFT_SIZE, sampleRate);
        this._analyserBusOffset = 0;
        this._audioData = this._analyserBus.audioData.channelData[0];
      },
      dspUpdateSizes: function dspUpdateSizes(fftSize) {
        var previousSmooth = new Float32Array(fftSize / 2);
        var blackmanTable = new Float32Array(fftSize);
        for (var i = 0; i < fftSize; i++) {
          blackmanTable[i] = blackman(i, fftSize);
        }
        this._previousSmooth = previousSmooth;
        this._blackmanTable = blackmanTable;
      },
      dspGetFloatFrequencyData: function dspGetFloatFrequencyData(array) {
        var fftSize = this._fftSize;
        var blackmanTable = this._blackmanTable;
        var previousSmooth = this._previousSmooth;
        var waveform = new Float32Array(fftSize);
        var length = Math.min(array.length, fftSize / 2);
        var s = this._smoothingTimeConstant;
        this.dspGetFloatTimeDomainData(waveform);
        for (var i = 0; i < fftSize; i++) {
          waveform[i] = waveform[i] * blackmanTable[i] || 0;
        }
        var spectrum = fft(waveform);
        for (var _i = 0; _i < length; _i++) {
          var v0 = spectrum[_i];
          previousSmooth[_i] = s * previousSmooth[_i] + (1 - s) * v0;
          var v1 = toDecibel(previousSmooth[_i]);
          array[_i] = Number.isFinite(v1) ? v1 : 0;
        }
      },
      dspGetByteFrequencyData: function dspGetByteFrequencyData(array) {
        var length = Math.min(array.length, this._fftSize / 2);
        var dBMin = this._minDecibels;
        var dBMax = this._maxDecibels;
        var spectrum = new Float32Array(length);
        this.dspGetFloatFrequencyData(spectrum);
        for (var i = 0; i < length; i++) {
          array[i] = Math.round(normalize(spectrum[i], dBMin, dBMax) * 255);
        }
      },
      dspGetByteTimeDomainData: function dspGetByteTimeDomainData(array) {
        var length = Math.min(array.length, this._fftSize);
        var waveform = new Float32Array(length);
        this.dspGetFloatTimeDomainData(waveform);
        for (var i = 0; i < length; i++) {
          array[i] = Math.round(normalize(waveform[i], -1, 1) * 255);
        }
      },
      dspGetFloatTimeDomainData: function dspGetFloatTimeDomainData(array) {
        var audioData = this._audioData;
        var fftSize = this._fftSize;
        var i0 = (this._analyserBusOffset - fftSize + MAX_FFT_SIZE) % MAX_FFT_SIZE;
        var i1 = Math.min(i0 + fftSize, MAX_FFT_SIZE);
        var copied = i1 - i0;
        array.set(audioData.subarray(i0, i1));
        if (copied !== fftSize) {
          var remain = fftSize - copied;
          var subarray2 = audioData.subarray(0, remain);
          array.set(subarray2, copied);
        }
      },
      dspProcess: function dspProcess() {
        var inputBus = this.inputs[0].bus;
        var outputBus = this.outputs[0].bus;
        var analyserBus = this._analyserBus;
        var blockSize = inputBus.audioData.length;
        outputBus.copyFrom(inputBus);
        analyserBus.copyFromWithOffset(inputBus, this._analyserBusOffset);
        this._analyserBusOffset += blockSize;
        if (MAX_FFT_SIZE <= this._analyserBusOffset) {
          this._analyserBusOffset = 0;
        }
      }
    };
    module.exports = AnalyserNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/AnalyserNode.js
var require_AnalyserNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/AnalyserNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var AnalyserNodeDSP = require_AnalyserNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var clamp2 = _require.clamp;
    var _require2 = require_utils();
    var toNumber = _require2.toNumber;
    var toPowerOfTwo = _require2.toPowerOfTwo;
    var _require3 = require_ChannelCountMode();
    var MAX = _require3.MAX;
    var DEFAULT_FFT_SIZE = 2048;
    var DEFAULT_MIN_DECIBELS = -100;
    var DEFAULT_MAX_DECIBELS = -30;
    var DEFAULT_SMOOTHING_TIME_CONSTANT = 0.8;
    var MIN_FFT_SIZE = 32;
    var MAX_FFT_SIZE = 32768;
    var AnalyserNode = (function(_AudioNode) {
      _inherits(AnalyserNode2, _AudioNode);
      function AnalyserNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, AnalyserNode2);
        var fftSize = defaults(opts.fftSize, DEFAULT_FFT_SIZE);
        var minDecibels = defaults(opts.minDecibels, DEFAULT_MIN_DECIBELS);
        var maxDecibels = defaults(opts.maxDecibels, DEFAULT_MAX_DECIBELS);
        var smoothingTimeConstant = defaults(opts.smoothingTimeConstant, DEFAULT_SMOOTHING_TIME_CONSTANT);
        var _this = _possibleConstructorReturn(this, (AnalyserNode2.__proto__ || Object.getPrototypeOf(AnalyserNode2)).call(this, context, opts, {
          inputs: [1],
          outputs: [1],
          channelCount: 1,
          channelCountMode: MAX
        }));
        _this._fftSize = fftSize;
        _this._minDecibels = minDecibels;
        _this._maxDecibels = maxDecibels;
        _this._smoothingTimeConstant = smoothingTimeConstant;
        _this.dspInit(context.sampleRate);
        _this.setFftSize(fftSize);
        return _this;
      }
      _createClass(AnalyserNode2, [{
        key: "getFftSize",
        value: function getFftSize() {
          return this._fftSize;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setFftSize",
        value: function setFftSize(value) {
          value = clamp2(value | 0, MIN_FFT_SIZE, MAX_FFT_SIZE);
          value = toPowerOfTwo(value, Math.ceil);
          this._fftSize = value;
          this.dspUpdateSizes(this._fftSize);
        }
        /**
         * @return {number}
         */
      }, {
        key: "getFrequencyBinCount",
        value: function getFrequencyBinCount() {
          return this._fftSize / 2;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getMinDecibels",
        value: function getMinDecibels() {
          return this._minDecibels;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setMinDecibels",
        value: function setMinDecibels(value) {
          value = toNumber(value);
          if (-Infinity < value && value < this._maxDecibels) {
            this._minDecibels = value;
          }
        }
        /**
         * @return {number}
         */
      }, {
        key: "getMaxDecibels",
        value: function getMaxDecibels() {
          return this._maxDecibels;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setMaxDecibels",
        value: function setMaxDecibels(value) {
          value = toNumber(value);
          if (this._minDecibels < value && value < Infinity) {
            this._maxDecibels = value;
          }
        }
        /**
         * @return {number}
         */
      }, {
        key: "getSmoothingTimeConstant",
        value: function getSmoothingTimeConstant() {
          return this._smoothingTimeConstant;
        }
        /**
         * @param {number}
         */
      }, {
        key: "setSmoothingTimeConstant",
        value: function setSmoothingTimeConstant(value) {
          value = clamp2(toNumber(value), 0, 1);
          this._smoothingTimeConstant = value;
        }
        /**
         * @param {Float32Array} array
         */
      }, {
        key: "getFloatFrequencyData",
        value: function getFloatFrequencyData(array) {
          this.dspGetFloatFrequencyData(array);
        }
        /**
         * @param {Uint8Array} array
         */
      }, {
        key: "getByteFrequencyData",
        value: function getByteFrequencyData(array) {
          this.dspGetByteFrequencyData(array);
        }
        /**
         * @param {Float32Array} array
         */
      }, {
        key: "getFloatTimeDomainData",
        value: function getFloatTimeDomainData(array) {
          this.dspGetFloatTimeDomainData(array);
        }
        /**
         * @param {Uint8Array} array
         */
      }, {
        key: "getByteTimeDomainData",
        value: function getByteTimeDomainData(array) {
          this.dspGetByteTimeDomainData(array);
        }
        /**
         * @param {number} numberOfChannels
         */
      }, {
        key: "channelDidUpdate",
        value: function channelDidUpdate(numberOfChannels) {
          this.outputs[0].setNumberOfChannels(numberOfChannels);
        }
      }]);
      return AnalyserNode2;
    })(AudioNode);
    Object.assign(AnalyserNode.prototype, AnalyserNodeDSP);
    module.exports = AnalyserNode;
  }
});

// node_modules/web-audio-engine/lib/impl/AudioBuffer.js
var require_AudioBuffer = __commonJS({
  "node_modules/web-audio-engine/lib/impl/AudioBuffer.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var AudioData = require_AudioData();
    var _require = require_utils();
    var toValidNumberOfChannels = _require.toValidNumberOfChannels;
    var toNumber = _require.toNumber;
    var toValidSampleRate = _require.toValidSampleRate;
    var AudioBuffer = (function() {
      function AudioBuffer2() {
        var opts = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
        _classCallCheck(this, AudioBuffer2);
        var numberOfChannels = opts.numberOfChannels;
        var length = opts.length;
        var sampleRate = opts.sampleRate;
        numberOfChannels = toValidNumberOfChannels(numberOfChannels);
        length = Math.max(0, toNumber(length));
        sampleRate = toValidSampleRate(sampleRate);
        this.audioData = new AudioData(numberOfChannels, length, sampleRate);
      }
      _createClass(AudioBuffer2, [{
        key: "getSampleRate",
        value: function getSampleRate() {
          return this.audioData.sampleRate;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getLength",
        value: function getLength() {
          return this.audioData.length;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getDuration",
        value: function getDuration() {
          return this.audioData.length / this.audioData.sampleRate;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getNumberOfChannels",
        value: function getNumberOfChannels() {
          return this.audioData.numberOfChannels;
        }
        /**
         * @return {Float32Array}
         */
      }, {
        key: "getChannelData",
        value: function getChannelData(channel) {
          return this.audioData.channelData[channel | 0];
        }
        /**
         * @param {Float32Array} destination
         * @param {number}       channelNumber
         * @param {number}       startInChannel
         */
      }, {
        key: "copyFromChannel",
        value: function copyFromChannel(destination, channelNumber, startInChannel) {
          var source = this.audioData.channelData[channelNumber | 0];
          startInChannel = startInChannel | 0;
          destination.set(source.subarray(startInChannel, startInChannel + destination.length));
        }
        /**
         * @param {Float32Array} source
         * @param {number}       channelNumber
         * @param {number}       startInChannel
         */
      }, {
        key: "copyToChannel",
        value: function copyToChannel(source, channelNumber, startInChannel) {
          var destination = this.audioData.channelData[channelNumber | 0];
          startInChannel = startInChannel | 0;
          destination.set(source, startInChannel);
        }
      }]);
      return AudioBuffer2;
    })();
    module.exports = AudioBuffer;
  }
});

// node_modules/web-audio-engine/lib/impl/AudioSourceNode.js
var require_AudioSourceNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/AudioSourceNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var AudioSourceNode = (function(_AudioNode) {
      _inherits(AudioSourceNode2, _AudioNode);
      function AudioSourceNode2(context, opts) {
        _classCallCheck(this, AudioSourceNode2);
        return _possibleConstructorReturn(this, (AudioSourceNode2.__proto__ || Object.getPrototypeOf(AudioSourceNode2)).call(this, context, opts, {
          inputs: [],
          outputs: [1]
        }));
      }
      _createClass(AudioSourceNode2, [{
        key: "enableOutputsIfNecessary",
        value: function enableOutputsIfNecessary() {
        }
      }, {
        key: "disableOutputsIfNecessary",
        value: function disableOutputsIfNecessary() {
        }
      }]);
      return AudioSourceNode2;
    })(AudioNode);
    module.exports = AudioSourceNode;
  }
});

// node_modules/web-audio-engine/lib/constants/PlaybackState.js
var require_PlaybackState = __commonJS({
  "node_modules/web-audio-engine/lib/constants/PlaybackState.js"(exports, module) {
    "use strict";
    module.exports = {
      UNSCHEDULED: "unscheduled",
      SCHEDULED: "scheduled",
      PLAYING: "playing",
      FINISHED: "finished"
    };
  }
});

// node_modules/web-audio-engine/lib/impl/AudioScheduledSourceNode.js
var require_AudioScheduledSourceNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/AudioScheduledSourceNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioSourceNode = require_AudioSourceNode();
    var _require = require_utils();
    var toNumber = _require.toNumber;
    var _require2 = require_PlaybackState();
    var UNSCHEDULED = _require2.UNSCHEDULED;
    var SCHEDULED = _require2.SCHEDULED;
    var PLAYING = _require2.PLAYING;
    var FINISHED = _require2.FINISHED;
    var AudioScheduledSourceNode = (function(_AudioSourceNode) {
      _inherits(AudioScheduledSourceNode2, _AudioSourceNode);
      function AudioScheduledSourceNode2(context, opts) {
        _classCallCheck(this, AudioScheduledSourceNode2);
        var _this = _possibleConstructorReturn(this, (AudioScheduledSourceNode2.__proto__ || Object.getPrototypeOf(AudioScheduledSourceNode2)).call(this, context, opts));
        _this._startTime = Infinity;
        _this._stopTime = Infinity;
        _this._startFrame = Infinity;
        _this._stopFrame = Infinity;
        return _this;
      }
      _createClass(AudioScheduledSourceNode2, [{
        key: "getStartTime",
        value: function getStartTime() {
          if (this._startTime !== Infinity) {
            return this._startTime;
          }
        }
        /**
         * @return {number}
         */
      }, {
        key: "getStopTime",
        value: function getStopTime() {
          if (this._stopTime !== Infinity) {
            return this._stopTime;
          }
        }
        /**
         * @return {string}
         */
      }, {
        key: "getPlaybackState",
        value: function getPlaybackState() {
          if (this._startTime === Infinity) {
            return UNSCHEDULED;
          }
          if (this.context.currentTime < this._startTime) {
            return SCHEDULED;
          }
          if (this._stopTime <= this.context.currentTime) {
            return FINISHED;
          }
          return PLAYING;
        }
        /**
         * @param {number} when
         */
      }, {
        key: "start",
        value: function start(when) {
          var _this2 = this;
          if (this._startTime !== Infinity) {
            return;
          }
          when = Math.max(this.context.currentTime, toNumber(when));
          this._startTime = when;
          this._startFrame = Math.round(when * this.sampleRate);
          this.context.sched(when, function() {
            _this2.outputs[0].enable();
          });
        }
        /**
         * @param {number} when
         */
      }, {
        key: "stop",
        value: function stop(when) {
          if (this._stopTime !== Infinity) {
            return;
          }
          when = Math.max(this.context.currentTime, this._startTime, toNumber(when));
          this._stopTime = when;
          this._stopFrame = Math.round(when * this.sampleRate);
        }
      }]);
      return AudioScheduledSourceNode2;
    })(AudioSourceNode);
    module.exports = AudioScheduledSourceNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/AudioBufferSourceNode.js
var require_AudioBufferSourceNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/AudioBufferSourceNode.js"(exports, module) {
    "use strict";
    var AudioBufferSourceNodeDSP = {
      dspInit: function dspInit() {
        this._phase = 0;
      },
      dspStart: function dspStart() {
        if (this._audioData) {
          var bufferSampleRate = this._audioData.sampleRate;
          var bufferDuration = this._audioData.length / bufferSampleRate;
          this._phase = Math.max(0, Math.min(this._offset, bufferDuration)) * bufferSampleRate;
        }
      },
      dspProcess: function dspProcess() {
        if (this._audioData === null) {
          return this.dspEmitEnded();
        }
        var blockSize = this.blockSize;
        var quantumStartFrame = this.context.currentSampleFrame;
        var quantumEndFrame = quantumStartFrame + blockSize;
        var sampleOffset = Math.max(0, this._startFrame - quantumStartFrame);
        var fillToSample = Math.min(quantumEndFrame, this._stopFrame) - quantumStartFrame;
        var outputs = this.outputs[0].bus.getMutableData();
        var writeIndex = 0;
        writeIndex = this.dspBufferRendering(outputs, sampleOffset, fillToSample, this.sampleRate);
        if (this._stopFrame <= quantumStartFrame + writeIndex) {
          var numberOfChannels = outputs.length;
          while (writeIndex < blockSize) {
            for (var ch = 0; ch < numberOfChannels; ch++) {
              outputs[ch][writeIndex] = 0;
            }
            writeIndex += 1;
          }
          this.dspEmitEnded();
        }
      },
      dspBufferRendering: function dspBufferRendering(outputs, writeIndex, inNumSamples, sampleRate) {
        var playbackRateValues = this._playbackRate.getSampleAccurateValues();
        var detuneValues = this._detune.getSampleAccurateValues();
        var numberOfChannels = this._audioData.numberOfChannels;
        var bufferLength = this._audioData.length;
        var bufferSampleRate = this._audioData.sampleRate;
        var bufferChannelData = this._audioData.channelData;
        var playbackRateToPhaseIncr = bufferSampleRate / sampleRate;
        var phase = this._phase;
        while (writeIndex < inNumSamples) {
          var playbackRateValue = playbackRateValues[writeIndex];
          var detuneValue = detuneValues[writeIndex];
          var computedPlaybackRate = playbackRateValue * Math.pow(2, detuneValue / 1200);
          for (var ch = 0; ch < numberOfChannels; ch++) {
            var v0 = bufferChannelData[ch][phase | 0] || 0;
            var v1 = bufferChannelData[ch][(phase | 0) + 1] || 0;
            outputs[ch][writeIndex] = v0 + phase % 1 * (v1 - v0);
          }
          writeIndex += 1;
          phase += playbackRateToPhaseIncr * Math.max(0, computedPlaybackRate);
          if (this._loop) {
            if (0 <= this._loopStart && this._loopStart < this._loopEnd) {
              var loopEndSamples = this._loopEnd * bufferSampleRate;
              if (loopEndSamples <= phase) {
                phase = this._loopStart * bufferSampleRate;
              }
            } else {
              if (bufferLength <= phase) {
                phase = 0;
              }
            }
          } else {
            if (bufferLength <= phase) {
              this.dspEmitEnded();
              break;
            }
          }
        }
        this._phase = phase;
        return writeIndex;
      },
      dspEmitEnded: function dspEmitEnded() {
        var _this = this;
        this._done = true;
        this.context.addPostProcess(function() {
          _this.outputs[0].bus.zeros();
          _this.outputs[0].disable();
          _this.dispatchEvent({ type: "ended" });
        });
      }
    };
    module.exports = AudioBufferSourceNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/AudioBufferSourceNode.js
var require_AudioBufferSourceNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/AudioBufferSourceNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    var _get = function get(object, property, receiver) {
      if (object === null) object = Function.prototype;
      var desc = Object.getOwnPropertyDescriptor(object, property);
      if (desc === void 0) {
        var parent = Object.getPrototypeOf(object);
        if (parent === null) {
          return void 0;
        } else {
          return get(parent, property, receiver);
        }
      } else if ("value" in desc) {
        return desc.value;
      } else {
        var getter = desc.get;
        if (getter === void 0) {
          return void 0;
        }
        return getter.call(receiver);
      }
    };
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioScheduledSourceNode = require_AudioScheduledSourceNode();
    var AudioBuffer = require_AudioBuffer();
    var AudioBufferSourceNodeDSP = require_AudioBufferSourceNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_utils();
    var toImpl = _require2.toImpl;
    var toNumber = _require2.toNumber;
    var _require3 = require_AudioParamRate();
    var CONTROL_RATE = _require3.CONTROL_RATE;
    var _require4 = require_PlaybackState();
    var FINISHED = _require4.FINISHED;
    var DEFAULT_PLAYBACK_RATE = 1;
    var DEFAULT_DETUNE = 0;
    var DEFAULT_LOOP = false;
    var DEFAULT_LOOP_START = 0;
    var DEFAULT_LOOP_END = 0;
    var AudioBufferSourceNode = (function(_AudioScheduledSource) {
      _inherits(AudioBufferSourceNode2, _AudioScheduledSource);
      function AudioBufferSourceNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, AudioBufferSourceNode2);
        var playbackRate = defaults(opts.playbackRate, DEFAULT_PLAYBACK_RATE);
        var detune = defaults(opts.detune, DEFAULT_DETUNE);
        var loop = defaults(opts.loop, DEFAULT_LOOP);
        var loopStart = defaults(opts.loopStart, DEFAULT_LOOP_START);
        var loopEnd = defaults(opts.loopEnd, DEFAULT_LOOP_END);
        var _this = _possibleConstructorReturn(this, (AudioBufferSourceNode2.__proto__ || Object.getPrototypeOf(AudioBufferSourceNode2)).call(this, context, opts));
        _this._buffer = null;
        _this._audioData = null;
        _this._playbackRate = _this.addParam(CONTROL_RATE, playbackRate);
        _this._detune = _this.addParam(CONTROL_RATE, detune);
        _this._loop = !!loop;
        _this._loopStart = loopStart;
        _this._loopEnd = loopEnd;
        _this._offset = 0;
        _this._duration = Infinity;
        _this._done = false;
        return _this;
      }
      _createClass(AudioBufferSourceNode2, [{
        key: "getBuffer",
        value: function getBuffer() {
          return this._buffer;
        }
        /**
         * @param {AudioBuffer} value
         */
      }, {
        key: "setBuffer",
        value: function setBuffer(value) {
          value = toImpl(value);
          if (value instanceof AudioBuffer) {
            this._buffer = value;
            this._audioData = this._buffer.audioData;
            this.outputs[0].setNumberOfChannels(this._audioData.numberOfChannels);
          }
        }
        /**
         * @return {number}
         */
      }, {
        key: "getStartOffset",
        value: function getStartOffset() {
          return this._offset;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getStartDuration",
        value: function getStartDuration() {
          if (this._duration !== Infinity) {
            return this._duration;
          }
        }
        /**
         * @return {string}
         */
      }, {
        key: "getPlaybackState",
        value: function getPlaybackState() {
          if (this._done) {
            return FINISHED;
          }
          return _get(AudioBufferSourceNode2.prototype.__proto__ || Object.getPrototypeOf(AudioBufferSourceNode2.prototype), "getPlaybackState", this).call(this);
        }
        /**
         * @return {AudioParam}
         */
      }, {
        key: "getPlaybackRate",
        value: function getPlaybackRate() {
          return this._playbackRate;
        }
        /**
         * @return {AudioParam}
         */
      }, {
        key: "getDetune",
        value: function getDetune() {
          return this._detune;
        }
        /**
         * @return {boolean}
         */
      }, {
        key: "getLoop",
        value: function getLoop() {
          return this._loop;
        }
        /**
         * @param {boolean}
         */
      }, {
        key: "setLoop",
        value: function setLoop(value) {
          this._loop = !!value;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getLoopStart",
        value: function getLoopStart() {
          return this._loopStart;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setLoopStart",
        value: function setLoopStart(value) {
          value = Math.max(0, toNumber(value));
          this._loopStart = value;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getLoopEnd",
        value: function getLoopEnd() {
          return this._loopEnd;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setLoopEnd",
        value: function setLoopEnd(value) {
          value = Math.max(0, toNumber(value));
          this._loopEnd = value;
        }
        /**
         * @param {number} when
         * @param {number} offset
         * @param {number} duration
         */
      }, {
        key: "start",
        value: function start(when, offset, duration) {
          var _this2 = this;
          if (this._startTime !== Infinity) {
            return;
          }
          offset = defaults(offset, 0);
          duration = defaults(duration, Infinity);
          when = Math.max(this.context.currentTime, toNumber(when));
          offset = Math.max(0, offset);
          duration = Math.max(0, toNumber(duration));
          this._startTime = when;
          this._startFrame = Math.round(when * this.sampleRate);
          this._offset = offset;
          if (duration !== Infinity) {
            this._duration = duration;
            this._stopFrame = Math.round((this._startTime + duration) * this.sampleRate);
          }
          this.context.sched(when, function() {
            _this2.dspStart();
            _this2.outputs[0].enable();
          });
        }
      }]);
      return AudioBufferSourceNode2;
    })(AudioScheduledSourceNode);
    Object.assign(AudioBufferSourceNode.prototype, AudioBufferSourceNodeDSP);
    module.exports = AudioBufferSourceNode;
  }
});

// node_modules/web-audio-engine/lib/config.js
var require_config = __commonJS({
  "node_modules/web-audio-engine/lib/config.js"(exports, module) {
    "use strict";
    module.exports = {
      sampleRate: 44100,
      numberOfChannels: 2,
      blockSize: 128,
      bitDepth: 16
    };
  }
});

// node_modules/web-audio-engine/lib/impl/AudioDestinationNode.js
var require_AudioDestinationNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/AudioDestinationNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var _require = require_utils();
    var toValidNumberOfChannels = _require.toValidNumberOfChannels;
    var _require2 = require_ChannelCountMode();
    var EXPLICIT = _require2.EXPLICIT;
    var AudioDestinationNode = (function(_AudioNode) {
      _inherits(AudioDestinationNode2, _AudioNode);
      function AudioDestinationNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, AudioDestinationNode2);
        var numberOfChannels = opts.numberOfChannels;
        numberOfChannels = toValidNumberOfChannels(numberOfChannels);
        var _this = _possibleConstructorReturn(this, (AudioDestinationNode2.__proto__ || Object.getPrototypeOf(AudioDestinationNode2)).call(this, context, opts, {
          inputs: [numberOfChannels],
          outputs: [],
          channelCount: numberOfChannels,
          channelCountMode: EXPLICIT,
          allowedMaxChannelCount: numberOfChannels
        }));
        _this._numberOfChannels = numberOfChannels | 0;
        _this._destinationChannelData = _this.inputs[0].bus.getChannelData();
        return _this;
      }
      _createClass(AudioDestinationNode2, [{
        key: "getMaxChannelCount",
        value: function getMaxChannelCount() {
          return this._numberOfChannels;
        }
        /**
         * @param {Float32Array[]} channelData
         * @param {number}         offset
         */
      }, {
        key: "process",
        value: function process2(channelData, offset) {
          var inputs = this.inputs;
          var destinationChannelData = this._destinationChannelData;
          var numberOfChannels = channelData.length;
          for (var i = 0, imax = inputs.length; i < imax; i++) {
            inputs[i].pull();
          }
          for (var ch = 0; ch < numberOfChannels; ch++) {
            channelData[ch].set(destinationChannelData[ch], offset);
          }
        }
      }]);
      return AudioDestinationNode2;
    })(AudioNode);
    module.exports = AudioDestinationNode;
  }
});

// node_modules/web-audio-engine/lib/impl/AudioListener.js
var require_AudioListener = __commonJS({
  "node_modules/web-audio-engine/lib/impl/AudioListener.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var AudioListener = (function() {
      function AudioListener2(context) {
        _classCallCheck(this, AudioListener2);
        this.context = context;
      }
      _createClass(AudioListener2, [{
        key: "setPosition",
        value: function setPosition() {
          throw new TypeError("NOT YET IMPLEMENTED");
        }
        /**
         * @param {number} x
         * @param {number} y
         * @param {number} z
         * @param {number} xUp
         * @param {number} yUp
         * @param {number} zUp
         */
        /* istanbul ignore next */
      }, {
        key: "setOrientation",
        value: function setOrientation() {
          throw new TypeError("NOT YET IMPLEMENTED");
        }
      }]);
      return AudioListener2;
    })();
    module.exports = AudioListener;
  }
});

// node_modules/web-audio-engine/lib/constants/AudioContextState.js
var require_AudioContextState = __commonJS({
  "node_modules/web-audio-engine/lib/constants/AudioContextState.js"(exports, module) {
    "use strict";
    module.exports = {
      RUNNING: "running",
      SUSPENDED: "suspended",
      CLOSED: "closed"
    };
  }
});

// node_modules/web-audio-engine/lib/impl/AudioContext.js
var require_AudioContext = __commonJS({
  "node_modules/web-audio-engine/lib/impl/AudioContext.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var config = require_config();
    var EventTarget = require_EventTarget();
    var AudioDestinationNode = require_AudioDestinationNode();
    var AudioListener = require_AudioListener();
    var _require = require_utils();
    var defaults = _require.defaults;
    var fillRange = _require.fillRange;
    var _require2 = require_utils();
    var toValidSampleRate = _require2.toValidSampleRate;
    var toValidBlockSize = _require2.toValidBlockSize;
    var toValidNumberOfChannels = _require2.toValidNumberOfChannels;
    var _require3 = require_AudioContextState();
    var RUNNING = _require3.RUNNING;
    var SUSPENDED = _require3.SUSPENDED;
    var CLOSED = _require3.CLOSED;
    var AudioContext = (function(_EventTarget) {
      _inherits(AudioContext2, _EventTarget);
      function AudioContext2() {
        var opts = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
        _classCallCheck(this, AudioContext2);
        var _this = _possibleConstructorReturn(this, (AudioContext2.__proto__ || Object.getPrototypeOf(AudioContext2)).call(this));
        var sampleRate = defaults(opts.sampleRate, config.sampleRate);
        var blockSize = defaults(opts.blockSize, config.blockSize);
        var numberOfChannels = defaults(opts.channels || opts.numberOfChannels, config.numberOfChannels);
        sampleRate = toValidSampleRate(sampleRate);
        blockSize = toValidBlockSize(blockSize);
        numberOfChannels = toValidNumberOfChannels(numberOfChannels);
        _this.sampleRate = sampleRate | 0;
        _this.blockSize = blockSize | 0;
        _this.numberOfChannels = numberOfChannels | 0;
        _this.currentTime = 0;
        _this.currentSampleFrame = 0;
        _this.state = SUSPENDED;
        _this._destination = new AudioDestinationNode(_this, { numberOfChannels });
        _this._listener = new AudioListener(_this);
        _this._sched = {};
        _this._callbacksForPostProcess = null;
        _this._currentFrameIndex = 0;
        return _this;
      }
      _createClass(AudioContext2, [{
        key: "getDestination",
        value: function getDestination() {
          return this._destination;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getSampleRate",
        value: function getSampleRate() {
          return this.sampleRate;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getCurrentTime",
        value: function getCurrentTime() {
          return this.currentTime;
        }
        /**
         * @return {AudioListener}
         */
      }, {
        key: "getListener",
        value: function getListener() {
          return this._listener;
        }
        /**
         * @return {string}
         */
      }, {
        key: "getState",
        value: function getState() {
          return this.state;
        }
        /**
         * @return {Promise<void>}
         */
      }, {
        key: "suspend",
        value: function suspend() {
          if (this.state === RUNNING) {
            return this.changeState(SUSPENDED);
          }
          return this.notChangeState();
        }
        /**
         * @return {Promise<void>}
         */
      }, {
        key: "resume",
        value: function resume() {
          if (this.state === SUSPENDED) {
            return this.changeState(RUNNING);
          }
          return this.notChangeState();
        }
        /**
         * @return {Promise<void>}
         */
      }, {
        key: "close",
        value: function close() {
          if (this.state !== CLOSED) {
            return this.changeState(CLOSED);
          }
          return this.notChangeState();
        }
        /**
         * @param {string} state
         * @return {Promise<void>}
         */
      }, {
        key: "changeState",
        value: function changeState(state) {
          var _this2 = this;
          this.state = state;
          return new Promise(function(resolve) {
            _this2.dispatchEvent({ type: "statechange" });
            resolve();
          });
        }
        /**
         * @return {Promise<void>}
         */
      }, {
        key: "notChangeState",
        value: function notChangeState() {
          return Promise.resolve();
        }
        /**
         * @param {number}   time
         * @param {function} task
         */
      }, {
        key: "sched",
        value: function sched(time, task) {
          var schedSampleFrame = Math.floor(time * this.sampleRate / this.blockSize) * this.blockSize | 0;
          if (!this._sched[schedSampleFrame]) {
            this._sched[schedSampleFrame] = [task];
          } else {
            this._sched[schedSampleFrame].push(task);
          }
        }
        /**
         * @param {function} task
         */
      }, {
        key: "addPostProcess",
        value: function addPostProcess(task) {
          if (this._callbacksForPostProcess === null) {
            this._callbacksForPostProcess = [task];
          } else {
            this._callbacksForPostProcess.push(task);
          }
        }
        /**
         * @param {Float32Array[]} channelData
         * @param {number}         offset
         */
      }, {
        key: "process",
        value: function process2(channelData, offset) {
          var destination = this._destination;
          if (this.state !== RUNNING) {
            var numberOfChannels = channelData.length;
            var offsetEnd = offset + this.blockSize;
            for (var ch = 0; ch < numberOfChannels; ch++) {
              fillRange(channelData[ch], offset, offsetEnd);
            }
          } else {
            var sched = this._sched;
            var currentSampleFrame = this.currentSampleFrame | 0;
            if (sched[currentSampleFrame]) {
              var tasks = sched[currentSampleFrame];
              for (var i = 0, imax = tasks.length; i < imax; i++) {
                tasks[i]();
              }
              delete sched[currentSampleFrame];
            }
            destination.process(channelData, offset);
            if (this._callbacksForPostProcess !== null) {
              var _tasks = this._callbacksForPostProcess;
              for (var _i = 0, _imax = _tasks.length; _i < _imax; _i++) {
                _tasks[_i]();
              }
              this._callbacksForPostProcess = null;
            }
            this.currentSampleFrame += this.blockSize;
            this.currentTime = this.currentSampleFrame / this.sampleRate;
          }
        }
        /**
         *
         */
      }, {
        key: "reset",
        value: function reset() {
          this.currentTime = 0;
          this.currentSampleFrame = 0;
          this.state = SUSPENDED;
          this._destination = new AudioDestinationNode(this, { numberOfChannels: this.numberOfChannels });
          this._listener = new AudioListener(this);
          this._sched = [];
          this._callbacksForPostProcess = null;
        }
      }]);
      return AudioContext2;
    })(EventTarget);
    module.exports = AudioContext;
  }
});

// node_modules/biquad-coeffs-webaudio-v2/lib/lowpass.js
var require_lowpass = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v2/lib/lowpass.js"(exports, module) {
    "use strict";
    module.exports = function(freq, q) {
      freq = Math.max(1e-6, Math.min(freq, 1));
      q = Math.max(1e-4, Math.min(q, 1e3));
      var w0 = 2 * Math.PI * freq;
      var sin = Math.sin(w0);
      var cos = Math.cos(w0);
      var alpha = sin / (2 * Math.pow(10, q / 20));
      var b0 = (1 - cos) * 0.5;
      var b1 = 1 - cos;
      var b2 = (1 - cos) * 0.5;
      var a0 = 1 + alpha;
      var a1 = -2 * cos;
      var a2 = 1 - alpha;
      return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
    };
  }
});

// node_modules/biquad-coeffs-webaudio-v2/lib/highpass.js
var require_highpass = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v2/lib/highpass.js"(exports, module) {
    "use strict";
    module.exports = function(freq, q) {
      freq = Math.max(1e-6, Math.min(freq, 1));
      q = Math.max(1e-4, Math.min(q, 1e3));
      var w0 = 2 * Math.PI * freq;
      var sin = Math.sin(w0);
      var cos = Math.cos(w0);
      var alpha = sin / (2 * Math.pow(10, q / 20));
      var b0 = (1 + cos) * 0.5;
      var b1 = -(1 + cos);
      var b2 = (1 + cos) * 0.5;
      var a0 = 1 + alpha;
      var a1 = -2 * cos;
      var a2 = 1 - alpha;
      return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
    };
  }
});

// node_modules/biquad-coeffs-webaudio-v1/lib/bandpass.js
var require_bandpass = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v1/lib/bandpass.js"(exports, module) {
    "use strict";
    module.exports = function(freq, q) {
      freq = Math.max(1e-6, Math.min(freq, 1));
      q = Math.max(1e-4, Math.min(q, 1e3));
      var w0 = 2 * Math.PI * freq;
      var sin = Math.sin(w0);
      var cos = Math.cos(w0);
      var alpha = sin / (2 * q);
      var b0 = alpha;
      var b1 = 0;
      var b2 = -alpha;
      var a0 = 1 + alpha;
      var a1 = -2 * cos;
      var a2 = 1 - alpha;
      return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
    };
  }
});

// node_modules/biquad-coeffs-webaudio-v2/lib/bandpass.js
var require_bandpass2 = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v2/lib/bandpass.js"(exports, module) {
    module.exports = require_bandpass();
  }
});

// node_modules/biquad-coeffs-webaudio-v1/lib/notch.js
var require_notch = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v1/lib/notch.js"(exports, module) {
    "use strict";
    module.exports = function(freq, q) {
      freq = Math.max(1e-6, Math.min(freq, 1));
      q = Math.max(1e-4, Math.min(q, 1e3));
      var w0 = 2 * Math.PI * freq;
      var sin = Math.sin(w0);
      var cos = Math.cos(w0);
      var alpha = sin / (2 * q);
      var b0 = 1;
      var b1 = -2 * cos;
      var b2 = 1;
      var a0 = 1 + alpha;
      var a1 = -2 * cos;
      var a2 = 1 - alpha;
      return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
    };
  }
});

// node_modules/biquad-coeffs-webaudio-v2/lib/notch.js
var require_notch2 = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v2/lib/notch.js"(exports, module) {
    module.exports = require_notch();
  }
});

// node_modules/biquad-coeffs-webaudio-v1/lib/allpass.js
var require_allpass = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v1/lib/allpass.js"(exports, module) {
    "use strict";
    module.exports = function(freq, q) {
      freq = Math.max(1e-6, Math.min(freq, 1));
      q = Math.max(1e-4, Math.min(q, 1e3));
      var w0 = 2 * Math.PI * freq;
      var sin = Math.sin(w0);
      var cos = Math.cos(w0);
      var alpha = sin / (2 * q);
      var b0 = 1 - alpha;
      var b1 = -2 * cos;
      var b2 = 1 + alpha;
      var a0 = 1 + alpha;
      var a1 = -2 * cos;
      var a2 = 1 - alpha;
      return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
    };
  }
});

// node_modules/biquad-coeffs-webaudio-v2/lib/allpass.js
var require_allpass2 = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v2/lib/allpass.js"(exports, module) {
    module.exports = require_allpass();
  }
});

// node_modules/biquad-coeffs-webaudio-v1/lib/peaking.js
var require_peaking = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v1/lib/peaking.js"(exports, module) {
    "use strict";
    module.exports = function(freq, q, gain) {
      freq = Math.max(1e-6, Math.min(freq, 1));
      q = Math.max(1e-4, Math.min(q, 1e3));
      gain = Math.max(-40, Math.min(gain, 40));
      var w0 = 2 * Math.PI * freq;
      var sin = Math.sin(w0);
      var cos = Math.cos(w0);
      var a = Math.pow(10, gain / 40);
      var alpha = sin / (2 * q);
      var b0 = 1 + alpha * a;
      var b1 = -2 * cos;
      var b2 = 1 - alpha * a;
      var a0 = 1 + alpha / a;
      var a1 = -2 * cos;
      var a2 = 1 - alpha / a;
      return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
    };
  }
});

// node_modules/biquad-coeffs-webaudio-v2/lib/peaking.js
var require_peaking2 = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v2/lib/peaking.js"(exports, module) {
    module.exports = require_peaking();
  }
});

// node_modules/biquad-coeffs-webaudio-v1/lib/lowshelf.js
var require_lowshelf = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v1/lib/lowshelf.js"(exports, module) {
    "use strict";
    module.exports = function(freq, _, gain) {
      freq = Math.max(1e-6, Math.min(freq, 1));
      gain = Math.max(-40, Math.min(gain, 40));
      var w0 = 2 * Math.PI * freq;
      var sin = Math.sin(w0);
      var cos = Math.cos(w0);
      var a = Math.pow(10, gain / 40);
      var alpha = sin / 2 * Math.sqrt(2);
      var alphamod = 2 * Math.sqrt(a) * alpha;
      var b0 = a * (a + 1 - (a - 1) * cos + alphamod);
      var b1 = 2 * a * (a - 1 - (a + 1) * cos);
      var b2 = a * (a + 1 - (a - 1) * cos - alphamod);
      var a0 = a + 1 + (a - 1) * cos + alphamod;
      var a1 = -2 * (a - 1 + (a + 1) * cos);
      var a2 = a + 1 + (a - 1) * cos - alphamod;
      return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
    };
  }
});

// node_modules/biquad-coeffs-webaudio-v2/lib/lowshelf.js
var require_lowshelf2 = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v2/lib/lowshelf.js"(exports, module) {
    module.exports = require_lowshelf();
  }
});

// node_modules/biquad-coeffs-webaudio-v1/lib/highshelf.js
var require_highshelf = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v1/lib/highshelf.js"(exports, module) {
    "use strict";
    module.exports = function(freq, _, gain) {
      freq = Math.max(1e-6, Math.min(freq, 1));
      gain = Math.max(-40, Math.min(gain, 40));
      var w0 = 2 * Math.PI * freq;
      var sin = Math.sin(w0);
      var cos = Math.cos(w0);
      var a = Math.pow(10, gain / 40);
      var alpha = sin / 2 * Math.sqrt(2);
      var alphamod = 2 * Math.sqrt(a) * alpha;
      var b0 = a * (a + 1 + (a - 1) * cos + alphamod);
      var b1 = -2 * a * (a - 1 + (a + 1) * cos);
      var b2 = a * (a + 1 + (a - 1) * cos - alphamod);
      var a0 = a + 1 - (a - 1) * cos + alphamod;
      var a1 = 2 * (a - 1 - (a + 1) * cos);
      var a2 = a + 1 - (a - 1) * cos - alphamod;
      return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
    };
  }
});

// node_modules/biquad-coeffs-webaudio-v2/lib/highshelf.js
var require_highshelf2 = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v2/lib/highshelf.js"(exports, module) {
    module.exports = require_highshelf();
  }
});

// node_modules/biquad-coeffs-webaudio-v2/lib/index.js
var require_lib = __commonJS({
  "node_modules/biquad-coeffs-webaudio-v2/lib/index.js"(exports, module) {
    module.exports["lowpass"] = require_lowpass();
    module.exports["highpass"] = require_highpass();
    module.exports["bandpass"] = require_bandpass2();
    module.exports["notch"] = require_notch2();
    module.exports["allpass"] = require_allpass2();
    module.exports["peaking"] = require_peaking2();
    module.exports["lowshelf"] = require_lowshelf2();
    module.exports["highshelf"] = require_highshelf2();
  }
});

// node_modules/biquad-coeffs-webaudio/lib/index.js
var require_lib2 = __commonJS({
  "node_modules/biquad-coeffs-webaudio/lib/index.js"(exports, module) {
    module.exports = require_lib();
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/BiquadFilterKernel.js
var require_BiquadFilterKernel = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/BiquadFilterKernel.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var BiquadFilterKernel = (function() {
      function BiquadFilterKernel2() {
        _classCallCheck(this, BiquadFilterKernel2);
        this.coefficients = [0, 0, 0, 0, 0];
        this._x1 = 0;
        this._x2 = 0;
        this._y1 = 0;
        this._y2 = 0;
      }
      _createClass(BiquadFilterKernel2, [{
        key: "process",
        value: function process2(input, output, inNumSamples) {
          var b0 = this.coefficients[0];
          var b1 = this.coefficients[1];
          var b2 = this.coefficients[2];
          var a1 = this.coefficients[3];
          var a2 = this.coefficients[4];
          var x0 = void 0;
          var x1 = this._x1;
          var x2 = this._x2;
          var y0 = void 0;
          var y1 = this._y1;
          var y2 = this._y2;
          for (var i = 0; i < inNumSamples; i++) {
            x0 = input[i];
            y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
            x2 = x1;
            x1 = x0;
            y2 = y1;
            y1 = y0;
            output[i] = y0;
          }
          this._x1 = flushDenormalFloatToZero(x1);
          this._x2 = flushDenormalFloatToZero(x2);
          this._y1 = flushDenormalFloatToZero(y1);
          this._y2 = flushDenormalFloatToZero(y2);
        }
      }, {
        key: "processWithCoefficients",
        value: function processWithCoefficients(input, output, inNumSamples, coefficients) {
          var b0 = this.coefficients[0];
          var b1 = this.coefficients[1];
          var b2 = this.coefficients[2];
          var a1 = this.coefficients[3];
          var a2 = this.coefficients[4];
          var x0 = void 0;
          var x1 = this._x1;
          var x2 = this._x2;
          var y0 = void 0;
          var y1 = this._y1;
          var y2 = this._y2;
          var step = 1 / inNumSamples;
          var b0Incr = (coefficients[0] - b0) * step;
          var b1Incr = (coefficients[1] - b1) * step;
          var b2Incr = (coefficients[2] - b2) * step;
          var a1Incr = (coefficients[3] - a1) * step;
          var a2Incr = (coefficients[4] - a2) * step;
          for (var i = 0; i < inNumSamples; i++) {
            x0 = input[i];
            y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
            x2 = x1;
            x1 = x0;
            y2 = y1;
            y1 = y0;
            b0 += b0Incr;
            b1 += b1Incr;
            b2 += b2Incr;
            a1 += a1Incr;
            a2 += a2Incr;
            output[i] = y0;
          }
          this._x1 = flushDenormalFloatToZero(x1);
          this._x2 = flushDenormalFloatToZero(x2);
          this._y1 = flushDenormalFloatToZero(y1);
          this._y2 = flushDenormalFloatToZero(y2);
          this.coefficients = coefficients;
        }
      }]);
      return BiquadFilterKernel2;
    })();
    function flushDenormalFloatToZero(f) {
      return Math.abs(f) < 1175494e-44 ? 0 : f;
    }
    module.exports = BiquadFilterKernel;
  }
});

// node_modules/web-audio-engine/lib/utils/FilterUtils.js
var require_FilterUtils = __commonJS({
  "node_modules/web-audio-engine/lib/utils/FilterUtils.js"(exports, module) {
    "use strict";
    function getFilterResponse(b, a, frequencyHz, magResponse, phaseResponse, sampleRate) {
      for (var i = 0, imax = frequencyHz.length; i < imax; i++) {
        var w0 = 2 * Math.PI * (frequencyHz[i] / sampleRate);
        var ca = compute(a, Math.cos, w0);
        var sa = compute(a, Math.sin, w0);
        var cb = compute(b, Math.cos, w0);
        var sb = compute(b, Math.sin, w0);
        magResponse[i] = Math.sqrt((cb * cb + sb * sb) / (ca * ca + sa * sa));
        phaseResponse[i] = Math.atan2(sa, ca) - Math.atan2(sb, cb);
      }
    }
    function compute(values, fn, w0) {
      var result = 0;
      for (var i = 0, imax = values.length; i < imax; i++) {
        result += values[i] * fn(w0 * i);
      }
      return result;
    }
    module.exports = { getFilterResponse };
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/BiquadFilterNode.js
var require_BiquadFilterNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/BiquadFilterNode.js"(exports, module) {
    "use strict";
    var BiquadCoeffs = require_lib2();
    var BiquadFilterKernel = require_BiquadFilterKernel();
    var _require = require_FilterUtils();
    var getFilterResponse = _require.getFilterResponse;
    var BiquadFilterNodeDSP = {
      dspInit: function dspInit() {
        this._kernels = [];
        this._quantumStartFrame = -1;
        this._coefficients = [0, 0, 0, 0, 0];
        this._prevFrequency = 0;
        this._prevDetune = 0;
        this._prevQ = 0;
        this._prevGain = 0;
      },
      dspUpdateKernel: function dspUpdateKernel(numberOfChannels) {
        if (numberOfChannels < this._kernels.length) {
          this._kernels.splice(numberOfChannels);
        } else if (this._kernels.length < numberOfChannels) {
          while (numberOfChannels !== this._kernels.length) {
            this._kernels.push(new BiquadFilterKernel(this, this._kernels.length));
          }
        }
        switch (numberOfChannels) {
          case 1:
            this.dspProcess = this.dspProcess1;
            break;
          case 2:
            this.dspProcess = this.dspProcess2;
            break;
          default:
            this.dspProcess = this.dspProcessN;
            break;
        }
      },
      dspProcess1: function dspProcess1() {
        var blockSize = this.blockSize;
        var quantumStartFrame = this.context.currentSampleFrame;
        var quantumEndFrame = quantumStartFrame + blockSize;
        var inputs = this.inputs[0].bus.getChannelData();
        var outputs = this.outputs[0].bus.getMutableData();
        var isCoefficientsUpdated = this.dspUpdateCoefficients();
        var coefficients = this._coefficients;
        var kernels = this._kernels;
        if (quantumStartFrame !== this._quantumStartFrame) {
          kernels[0].coefficients = coefficients;
          kernels[0].process(inputs[0], outputs[0], blockSize);
        } else if (isCoefficientsUpdated) {
          kernels[0].processWithCoefficients(inputs[0], outputs[0], blockSize, coefficients);
        } else {
          kernels[0].process(inputs[0], outputs[0], blockSize);
        }
        this._quantumStartFrame = quantumEndFrame;
      },
      dspProcess2: function dspProcess2() {
        var blockSize = this.blockSize;
        var quantumStartFrame = this.context.currentSampleFrame;
        var quantumEndFrame = quantumStartFrame + blockSize;
        var inputs = this.inputs[0].bus.getChannelData();
        var outputs = this.outputs[0].bus.getMutableData();
        var isCoefficientsUpdated = this.dspUpdateCoefficients();
        var coefficients = this._coefficients;
        var kernels = this._kernels;
        if (quantumStartFrame !== this._quantumStartFrame) {
          kernels[0].coefficients = coefficients;
          kernels[1].coefficients = coefficients;
          kernels[0].process(inputs[0], outputs[0], blockSize);
          kernels[1].process(inputs[1], outputs[1], blockSize);
        } else if (isCoefficientsUpdated) {
          kernels[0].processWithCoefficients(inputs[0], outputs[0], blockSize, coefficients);
          kernels[1].processWithCoefficients(inputs[1], outputs[1], blockSize, coefficients);
        } else {
          kernels[0].process(inputs[0], outputs[0], blockSize);
          kernels[1].process(inputs[1], outputs[1], blockSize);
        }
        this._quantumStartFrame = quantumEndFrame;
      },
      dspProcessN: function dspProcessN() {
        var blockSize = this.blockSize;
        var quantumStartFrame = this.context.currentSampleFrame;
        var quantumEndFrame = quantumStartFrame + blockSize;
        var inputs = this.inputs[0].bus.getChannelData();
        var outputs = this.outputs[0].bus.getMutableData();
        var isCoefficientsUpdated = this.dspUpdateCoefficients();
        var coefficients = this._coefficients;
        var kernels = this._kernels;
        if (quantumStartFrame !== this._quantumStartFrame) {
          for (var i = 0, imax = kernels.length; i < imax; i++) {
            kernels[i].coefficients = coefficients;
            kernels[i].process(inputs[i], outputs[i], blockSize);
          }
        } else if (isCoefficientsUpdated) {
          for (var _i = 0, _imax = kernels.length; _i < _imax; _i++) {
            kernels[_i].processWithCoefficients(inputs[_i], outputs[_i], blockSize, coefficients);
          }
        } else {
          for (var _i2 = 0, _imax2 = kernels.length; _i2 < _imax2; _i2++) {
            kernels[_i2].process(inputs[_i2], outputs[_i2], blockSize);
          }
        }
        this._quantumStartFrame = quantumEndFrame;
      },
      dspUpdateCoefficients: function dspUpdateCoefficients() {
        var frequency = this._frequency.getSampleAccurateValues()[0];
        var detune = this._detune.getSampleAccurateValues()[0];
        var Q = this._Q.getSampleAccurateValues()[0];
        var gain = this._gain.getSampleAccurateValues()[0];
        if (frequency === this._prevFrequency && detune === this._prevDetune && Q === this._prevQ && gain === this._prevGain) {
          return false;
        }
        var normalizedFrequency = frequency / this.sampleRate * Math.pow(2, detune / 1200);
        this._coefficients = BiquadCoeffs[this._type](normalizedFrequency, Q, gain);
        this._prevFrequency = frequency;
        this._prevDetune = detune;
        this._prevQ = Q;
        this._prevGain = gain;
        return true;
      },
      dspGetFrequencyResponse: function dspGetFrequencyResponse(frequencyHz, magResponse, phaseResponse) {
        var frequency = this._frequency.getValue();
        var detune = this._detune.getValue();
        var Q = this._Q.getValue();
        var gain = this._gain.getValue();
        var normalizedFrequency = frequency / this.sampleRate * Math.pow(2, detune / 1200);
        var coefficients = BiquadCoeffs[this._type](normalizedFrequency, Q, gain);
        var b = [coefficients[0], coefficients[1], coefficients[2]];
        var a = [1, coefficients[3], coefficients[4]];
        getFilterResponse(b, a, frequencyHz, magResponse, phaseResponse, this.sampleRate);
      }
    };
    module.exports = BiquadFilterNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/constants/BiquadFilterType.js
var require_BiquadFilterType = __commonJS({
  "node_modules/web-audio-engine/lib/constants/BiquadFilterType.js"(exports, module) {
    "use strict";
    module.exports = {
      LOWPASS: "lowpass",
      HIGHPASS: "highpass",
      BANDPASS: "bandpass",
      LOWSHELF: "lowshelf",
      HIGHSHELF: "highshelf",
      PEAKING: "peaking",
      NOTCH: "notch",
      ALLPASS: "allpass"
    };
  }
});

// node_modules/web-audio-engine/lib/impl/BiquadFilterNode.js
var require_BiquadFilterNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/BiquadFilterNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var BiquadFilterNodeDSP = require_BiquadFilterNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_ChannelCountMode();
    var MAX = _require2.MAX;
    var _require3 = require_AudioParamRate();
    var CONTROL_RATE = _require3.CONTROL_RATE;
    var _require4 = require_BiquadFilterType();
    var LOWPASS = _require4.LOWPASS;
    var _require5 = require_BiquadFilterType();
    var HIGHPASS = _require5.HIGHPASS;
    var _require6 = require_BiquadFilterType();
    var BANDPASS = _require6.BANDPASS;
    var _require7 = require_BiquadFilterType();
    var LOWSHELF = _require7.LOWSHELF;
    var _require8 = require_BiquadFilterType();
    var HIGHSHELF = _require8.HIGHSHELF;
    var _require9 = require_BiquadFilterType();
    var PEAKING = _require9.PEAKING;
    var _require10 = require_BiquadFilterType();
    var NOTCH = _require10.NOTCH;
    var _require11 = require_BiquadFilterType();
    var ALLPASS = _require11.ALLPASS;
    var allowedBiquadFilterTypes = [LOWPASS, HIGHPASS, BANDPASS, LOWSHELF, HIGHSHELF, PEAKING, NOTCH, ALLPASS];
    var DEFAULT_TYPE = LOWPASS;
    var DEFAULT_FREQUENCY = 350;
    var DEFAULT_DETUNE = 0;
    var DEFAULT_Q = 1;
    var DEFAULT_GAIN = 0;
    var BiquadFilterNode = (function(_AudioNode) {
      _inherits(BiquadFilterNode2, _AudioNode);
      function BiquadFilterNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, BiquadFilterNode2);
        var type = defaults(opts.type, DEFAULT_TYPE);
        var frequency = defaults(opts.frequency, DEFAULT_FREQUENCY);
        var detune = defaults(opts.detune, DEFAULT_DETUNE);
        var Q = defaults(opts.Q, DEFAULT_Q);
        var gain = defaults(opts.gain, DEFAULT_GAIN);
        var _this = _possibleConstructorReturn(this, (BiquadFilterNode2.__proto__ || Object.getPrototypeOf(BiquadFilterNode2)).call(this, context, opts, {
          inputs: [1],
          outputs: [1],
          channelCount: 2,
          channelCountMode: MAX
        }));
        _this._type = type;
        _this._frequency = _this.addParam(CONTROL_RATE, frequency);
        _this._detune = _this.addParam(CONTROL_RATE, detune);
        _this._Q = _this.addParam(CONTROL_RATE, Q);
        _this._gain = _this.addParam(CONTROL_RATE, gain);
        _this.dspInit();
        _this.dspUpdateKernel(1);
        return _this;
      }
      _createClass(BiquadFilterNode2, [{
        key: "getType",
        value: function getType() {
          return this._type;
        }
        /**
         * @param {string} value
         */
      }, {
        key: "setType",
        value: function setType(value) {
          if (allowedBiquadFilterTypes.indexOf(value) !== -1) {
            this._type = value;
          }
        }
        /**
         * @return {AudioParam}
         */
      }, {
        key: "getFrequency",
        value: function getFrequency() {
          return this._frequency;
        }
        /**
         * @return {AudioParam}
         */
      }, {
        key: "getDetune",
        value: function getDetune() {
          return this._detune;
        }
        /**
         * @return {AudioParam}
         */
      }, {
        key: "getQ",
        value: function getQ() {
          return this._Q;
        }
        /**
         * @return {AudioParam}
         */
      }, {
        key: "getGain",
        value: function getGain() {
          return this._gain;
        }
        /**
         * @param {Float32Array} frequencyHz
         * @param {Float32Array} magResponse
         * @param {Float32Array} phaseResponse
         */
      }, {
        key: "getFrequencyResponse",
        value: function getFrequencyResponse(frequencyHz, magResponse, phaseResponse) {
          this.dspGetFrequencyResponse(frequencyHz, magResponse, phaseResponse);
        }
        /**
         * @param {number} numberOfChannels
         */
      }, {
        key: "channelDidUpdate",
        value: function channelDidUpdate(numberOfChannels) {
          this.dspUpdateKernel(numberOfChannels);
          this.outputs[0].setNumberOfChannels(numberOfChannels);
        }
        /**
         * @return {number}
         */
      }, {
        key: "getTailTime",
        value: function getTailTime() {
          return 0.2;
        }
      }]);
      return BiquadFilterNode2;
    })(AudioNode);
    Object.assign(BiquadFilterNode.prototype, BiquadFilterNodeDSP);
    module.exports = BiquadFilterNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/ChannelMergerNode.js
var require_ChannelMergerNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/ChannelMergerNode.js"(exports, module) {
    "use strict";
    var ChannelMergerNodeDSP = {
      dspProcess: function dspProcess() {
        var outputBus = this.outputs[0].bus;
        var inputBuses = this.inputs.map(function(input) {
          return input.bus;
        });
        var allSilent = inputBuses.every(function(inputBus) {
          return inputBus.isSilent;
        });
        outputBus.zeros();
        if (!allSilent) {
          var outputChannelData = outputBus.getMutableData();
          for (var i = 0, imax = inputBuses.length; i < imax; i++) {
            outputChannelData[i].set(inputBuses[i].getChannelData()[0]);
          }
        }
      }
    };
    module.exports = ChannelMergerNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/ChannelMergerNode.js
var require_ChannelMergerNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/ChannelMergerNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    var _get = function get(object, property, receiver) {
      if (object === null) object = Function.prototype;
      var desc = Object.getOwnPropertyDescriptor(object, property);
      if (desc === void 0) {
        var parent = Object.getPrototypeOf(object);
        if (parent === null) {
          return void 0;
        } else {
          return get(parent, property, receiver);
        }
      } else if ("value" in desc) {
        return desc.value;
      } else {
        var getter = desc.get;
        if (getter === void 0) {
          return void 0;
        }
        return getter.call(receiver);
      }
    };
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var ChannelMergerNodeDSP = require_ChannelMergerNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var fill = _require.fill;
    var _require2 = require_utils();
    var toValidNumberOfChannels = _require2.toValidNumberOfChannels;
    var _require3 = require_ChannelCountMode();
    var EXPLICIT = _require3.EXPLICIT;
    var DEFAULT_NUMBER_OF_INPUTS = 6;
    var ChannelMergerNode = (function(_AudioNode) {
      _inherits(ChannelMergerNode2, _AudioNode);
      function ChannelMergerNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, ChannelMergerNode2);
        var numberOfInputs = defaults(opts.numberOfInputs, DEFAULT_NUMBER_OF_INPUTS);
        numberOfInputs = toValidNumberOfChannels(numberOfInputs);
        return _possibleConstructorReturn(this, (ChannelMergerNode2.__proto__ || Object.getPrototypeOf(ChannelMergerNode2)).call(this, context, opts, {
          inputs: fill(new Array(numberOfInputs), 1),
          outputs: [numberOfInputs],
          channelCount: 1,
          channelCountMode: EXPLICIT,
          allowedMaxChannelCount: 1,
          allowedChannelCountMode: [EXPLICIT]
        }));
      }
      _createClass(ChannelMergerNode2, [{
        key: "disableOutputsIfNecessary",
        value: function disableOutputsIfNecessary() {
          if (this.isEnabled()) {
            var inputs = this.inputs;
            for (var i = 0, imax = inputs.length; i < imax; i++) {
              if (inputs[i].isEnabled()) {
                return;
              }
            }
            _get(ChannelMergerNode2.prototype.__proto__ || Object.getPrototypeOf(ChannelMergerNode2.prototype), "disableOutputsIfNecessary", this).call(this);
          }
        }
      }]);
      return ChannelMergerNode2;
    })(AudioNode);
    Object.assign(ChannelMergerNode.prototype, ChannelMergerNodeDSP);
    module.exports = ChannelMergerNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/ChannelSplitterNode.js
var require_ChannelSplitterNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/ChannelSplitterNode.js"(exports, module) {
    "use strict";
    var ChannelSplitterNodeDSP = {
      dspProcess: function dspProcess() {
        var inputBus = this.inputs[0].bus;
        var outputs = this.outputs;
        if (inputBus.isSilent) {
          for (var i = 0, imax = outputs.length; i < imax; i++) {
            outputs[i].bus.zeros();
          }
        } else {
          var inputChannelData = inputBus.getChannelData();
          for (var _i = 0, _imax = outputs.length; _i < _imax; _i++) {
            var outputBus = outputs[_i].bus;
            if (inputChannelData[_i]) {
              outputBus.getMutableData()[0].set(inputChannelData[_i]);
            } else {
              outputBus.zeros();
            }
          }
        }
      }
    };
    module.exports = ChannelSplitterNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/ChannelSplitterNode.js
var require_ChannelSplitterNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/ChannelSplitterNode.js"(exports, module) {
    "use strict";
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var ChannelSplitterNodeDSP = require_ChannelSplitterNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var fill = _require.fill;
    var _require2 = require_utils();
    var toValidNumberOfChannels = _require2.toValidNumberOfChannels;
    var _require3 = require_ChannelCountMode();
    var MAX = _require3.MAX;
    var DEFAULT_NUMBER_OF_OUTPUTS = 6;
    var ChannelSplitterNode = (function(_AudioNode) {
      _inherits(ChannelSplitterNode2, _AudioNode);
      function ChannelSplitterNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, ChannelSplitterNode2);
        var numberOfOutputs = defaults(opts.numberOfOutputs, DEFAULT_NUMBER_OF_OUTPUTS);
        numberOfOutputs = toValidNumberOfChannels(numberOfOutputs);
        return _possibleConstructorReturn(this, (ChannelSplitterNode2.__proto__ || Object.getPrototypeOf(ChannelSplitterNode2)).call(this, context, opts, {
          inputs: [1],
          outputs: fill(new Array(numberOfOutputs), 1),
          channelCount: 2,
          channelCountMode: MAX
        }));
      }
      return ChannelSplitterNode2;
    })(AudioNode);
    Object.assign(ChannelSplitterNode.prototype, ChannelSplitterNodeDSP);
    module.exports = ChannelSplitterNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/ConstantSourceNode.js
var require_ConstantSourceNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/ConstantSourceNode.js"(exports, module) {
    "use strict";
    var _require = require_utils();
    var fill = _require.fill;
    var ConstantSourceNode = {
      dspInit: function dspInit() {
      },
      dspProcess: function dspProcess() {
        var offsetParam = this._offset;
        var outputBus = this.outputs[0].bus;
        var outputs = outputBus.getMutableData();
        if (offsetParam.hasSampleAccurateValues()) {
          outputs[0].set(offsetParam.getSampleAccurateValues());
        } else {
          fill(outputs[0], offsetParam.getValue());
        }
      }
    };
    module.exports = ConstantSourceNode;
  }
});

// node_modules/web-audio-engine/lib/impl/ConstantSourceNode.js
var require_ConstantSourceNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/ConstantSourceNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioScheduledSourceNode = require_AudioScheduledSourceNode();
    var ConstantSourceNodeDSP = require_ConstantSourceNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_ChannelCountMode();
    var MAX = _require2.MAX;
    var _require3 = require_AudioParamRate();
    var AUDIO_RATE = _require3.AUDIO_RATE;
    var DEFAULT_OFFSET = 1;
    var ConstantSourceNode = (function(_AudioScheduledSource) {
      _inherits(ConstantSourceNode2, _AudioScheduledSource);
      function ConstantSourceNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, ConstantSourceNode2);
        var offset = defaults(opts.offset, DEFAULT_OFFSET);
        var _this = _possibleConstructorReturn(this, (ConstantSourceNode2.__proto__ || Object.getPrototypeOf(ConstantSourceNode2)).call(this, context, opts, {
          inputs: [1],
          outputs: [1],
          channelCount: 2,
          channelCountMode: MAX
        }));
        _this._offset = _this.addParam(AUDIO_RATE, offset);
        return _this;
      }
      _createClass(ConstantSourceNode2, [{
        key: "getOffset",
        value: function getOffset() {
          return this._offset;
        }
      }]);
      return ConstantSourceNode2;
    })(AudioScheduledSourceNode);
    Object.assign(ConstantSourceNode.prototype, ConstantSourceNodeDSP);
    module.exports = ConstantSourceNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/ConvolverNode.js
var require_ConvolverNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/ConvolverNode.js"(exports, module) {
    "use strict";
    var ConvolverNodeDSP = {
      dspProcess: function dspProcess() {
        var outputBus = this.outputs[0].bus;
        outputBus.zeros();
        outputBus.sumFrom(this.inputs[0].bus);
      }
    };
    module.exports = ConvolverNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/ConvolverNode.js
var require_ConvolverNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/ConvolverNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var AudioBuffer = require_AudioBuffer();
    var ConvolverNodeDSP = require_ConvolverNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_utils();
    var toImpl = _require2.toImpl;
    var _require3 = require_ChannelCountMode();
    var CLAMPED_MAX = _require3.CLAMPED_MAX;
    var EXPLICIT = _require3.EXPLICIT;
    var DEFAULT_DISABLE_NORMALIZATION = false;
    var ConvolverNode = (function(_AudioNode) {
      _inherits(ConvolverNode2, _AudioNode);
      function ConvolverNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, ConvolverNode2);
        var disableNormalization = defaults(opts.disableNormalization, DEFAULT_DISABLE_NORMALIZATION);
        var _this = _possibleConstructorReturn(this, (ConvolverNode2.__proto__ || Object.getPrototypeOf(ConvolverNode2)).call(this, context, opts, {
          inputs: [1],
          outputs: [1],
          channelCount: 2,
          channelCountMode: CLAMPED_MAX,
          allowedMaxChannelCount: 2,
          allowedChannelCountMode: [CLAMPED_MAX, EXPLICIT]
        }));
        _this._buffer = null;
        _this._audioData = null;
        _this._normalize = !disableNormalization;
        return _this;
      }
      _createClass(ConvolverNode2, [{
        key: "getBuffer",
        value: function getBuffer() {
          return this._buffer;
        }
        /**
         * @param {AudioBuffer} value
         */
      }, {
        key: "setBuffer",
        value: function setBuffer(value) {
          value = toImpl(value);
          if (value instanceof AudioBuffer) {
            this._buffer = value;
            this._audioData = this._buffer.audioData;
          }
        }
        /**
         * @return {boolean}
         */
      }, {
        key: "getNormalize",
        value: function getNormalize() {
          return this._normalize;
        }
        /**
         * @param {boolean} value
         */
      }, {
        key: "setNormalize",
        value: function setNormalize(value) {
          this._normalize = !!value;
        }
        /**
         * @param {number} numberOfChannels
         */
      }, {
        key: "channelDidUpdate",
        value: function channelDidUpdate(numberOfChannels) {
          numberOfChannels = Math.min(numberOfChannels, 2);
          this.outputs[0].setNumberOfChannels(numberOfChannels);
        }
      }]);
      return ConvolverNode2;
    })(AudioNode);
    Object.assign(ConvolverNode.prototype, ConvolverNodeDSP);
    module.exports = ConvolverNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/DelayNode.js
var require_DelayNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/DelayNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var DelayNodeDSP = {
      dspInit: function dspInit(maxDelayTime) {
        this._kernels = [];
        this._delayBufferLength = this.dspComputeDelayBufferLength(maxDelayTime);
        this._delayIndices = new Float32Array(this.blockSize);
      },
      dspComputeDelayBufferLength: function dspComputeDelayBufferLength(delayTime) {
        return Math.ceil(delayTime * this.sampleRate / this.blockSize) * this.blockSize + this.blockSize;
      },
      dspUpdateKernel: function dspUpdateKernel(numberOfChannels) {
        if (numberOfChannels < this._kernels.length) {
          this._kernels.splice(numberOfChannels);
        } else if (this._kernels.length < numberOfChannels) {
          while (numberOfChannels !== this._kernels.length) {
            this._kernels.push(new DelayKernel(this, this._kernels.length));
          }
        }
        switch (numberOfChannels) {
          case 1:
            this.dspProcess = this.dspProcess1;
            break;
          case 2:
            this.dspProcess = this.dspProcess2;
            break;
          default:
            this.dspProcess = this.dspProcessN;
            break;
        }
      },
      dspProcess1: function dspProcess1() {
        var blockSize = this.blockSize;
        var inputs = this.inputs[0].bus.getChannelData();
        var outputs = this.outputs[0].bus.getMutableData();
        var delayIndices = this._delayIndices;
        var kernel = this._kernels[0];
        if (this._delayTime.hasSampleAccurateValues()) {
          kernel.computeAccurateDelayIndices(delayIndices, this._delayTime.getSampleAccurateValues());
          kernel.processWithAccurateDelayIndices(inputs[0], outputs[0], delayIndices, blockSize);
        } else {
          kernel.computeStaticDelayIndices(delayIndices, this._delayTime.getValue());
          kernel.processWithStaticDelayIndices(inputs[0], outputs[0], delayIndices, blockSize);
        }
      },
      dspProcess2: function dspProcess2() {
        var blockSize = this.blockSize;
        var inputs = this.inputs[0].bus.getChannelData();
        var outputs = this.outputs[0].bus.getMutableData();
        var delayIndices = this._delayIndices;
        var kernels = this._kernels;
        if (this._delayTime.hasSampleAccurateValues()) {
          kernels[0].computeAccurateDelayIndices(delayIndices, this._delayTime.getSampleAccurateValues());
          kernels[0].processWithAccurateDelayIndices(inputs[0], outputs[0], delayIndices, blockSize);
          kernels[1].processWithAccurateDelayIndices(inputs[1], outputs[1], delayIndices, blockSize);
        } else {
          kernels[0].computeStaticDelayIndices(delayIndices, this._delayTime.getValue());
          kernels[0].processWithStaticDelayIndices(inputs[0], outputs[0], delayIndices, blockSize);
          kernels[1].processWithStaticDelayIndices(inputs[1], outputs[1], delayIndices, blockSize);
        }
      },
      dspProcessN: function dspProcessN() {
        var blockSize = this.blockSize;
        var inputs = this.inputs[0].bus.getChannelData();
        var outputs = this.outputs[0].bus.getMutableData();
        var delayIndices = this._delayIndices;
        var kernels = this._kernels;
        if (this._delayTime.hasSampleAccurateValues()) {
          kernels[0].computeAccurateDelayIndices(delayIndices, this._delayTime.getSampleAccurateValues());
          for (var i = 0, imax = kernels.length; i < imax; i++) {
            kernels[i].processWithAccurateDelayIndices(inputs[i], outputs[i], delayIndices, blockSize);
          }
        } else {
          kernels[0].computeStaticDelayIndices(delayIndices, this._delayTime.getValue());
          for (var _i = 0, _imax = kernels.length; _i < _imax; _i++) {
            kernels[_i].processWithStaticDelayIndices(inputs[_i], outputs[_i], delayIndices, blockSize);
          }
        }
      }
    };
    var DelayKernel = (function() {
      function DelayKernel2(delayNode) {
        _classCallCheck(this, DelayKernel2);
        this._sampleRate = delayNode.sampleRate;
        this._maxDelayTime = delayNode._maxDelayTime;
        this._delayBufferLength = delayNode._delayBufferLength;
        this._delayBuffer = new Float32Array(this._delayBufferLength);
        this._virtualDelayIndex = 0;
      }
      _createClass(DelayKernel2, [{
        key: "computeStaticDelayIndices",
        value: function computeStaticDelayIndices(delayIndices, delayTime) {
          var sampleRate = this._sampleRate;
          var maxDelayTime = this._maxDelayTime;
          var delayBufferLength = this._delayBufferLength;
          var virtualReadIndex = this._virtualDelayIndex;
          delayTime = Math.max(0, Math.min(delayTime, maxDelayTime));
          var delayIndex = virtualReadIndex - delayTime * sampleRate;
          if (delayIndex < 0) {
            delayIndex += delayBufferLength;
          }
          for (var i = 0, imax = delayIndices.length; i < imax; i++) {
            delayIndices[i] = delayIndex++;
            if (delayBufferLength <= delayIndex) {
              delayIndex -= delayBufferLength;
            }
          }
          return delayIndices;
        }
      }, {
        key: "computeAccurateDelayIndices",
        value: function computeAccurateDelayIndices(delayIndices, delayTimes) {
          var sampleRate = this._sampleRate;
          var maxDelayTime = this._maxDelayTime;
          var delayBufferLength = this._delayBufferLength;
          var virtualReadIndex = this._virtualDelayIndex;
          for (var i = 0, imax = delayIndices.length; i < imax; i++) {
            var delayTime = Math.max(0, Math.min(delayTimes[i], maxDelayTime));
            var delayIndex = virtualReadIndex + i - delayTime * sampleRate;
            if (delayIndex < 0) {
              delayIndex += delayBufferLength;
            }
            delayIndices[i] = delayIndex;
          }
          return delayIndices;
        }
      }, {
        key: "processWithStaticDelayIndices",
        value: function processWithStaticDelayIndices(input, output, delayIndices, inNumSamples) {
          var delayBufferLength = this._delayBufferLength;
          var delayBuffer = this._delayBuffer;
          this._delayBuffer.set(input, this._virtualDelayIndex);
          var ia = delayIndices[0] % 1;
          if (ia === 0) {
            for (var i = 0; i < inNumSamples; i++) {
              output[i] = delayBuffer[delayIndices[i]];
            }
          } else {
            for (var _i2 = 0; _i2 < inNumSamples; _i2++) {
              var i0 = delayIndices[_i2] | 0;
              var i1 = (i0 + 1) % delayBufferLength;
              output[_i2] = delayBuffer[i0] + ia * (delayBuffer[i1] - delayBuffer[i0]);
            }
          }
          this._virtualDelayIndex += inNumSamples;
          if (this._virtualDelayIndex === delayBufferLength) {
            this._virtualDelayIndex = 0;
          }
        }
      }, {
        key: "processWithAccurateDelayIndices",
        value: function processWithAccurateDelayIndices(input, output, delayIndices, inNumSamples) {
          var delayBufferLength = this._delayBufferLength;
          var delayBuffer = this._delayBuffer;
          delayBuffer.set(input, this._virtualDelayIndex);
          for (var i = 0; i < inNumSamples; i++) {
            var ix = delayIndices[i];
            var i0 = ix | 0;
            var ia = ix % 1;
            if (ia === 0) {
              output[i] = delayBuffer[i0];
            } else {
              var i1 = (i0 + 1) % delayBufferLength;
              output[i] = delayBuffer[i0] + ia * (delayBuffer[i1] - delayBuffer[i0]);
            }
          }
          this._virtualDelayIndex += inNumSamples;
          if (this._virtualDelayIndex === delayBufferLength) {
            this._virtualDelayIndex = 0;
          }
        }
      }]);
      return DelayKernel2;
    })();
    module.exports = DelayNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/DelayNode.js
var require_DelayNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/DelayNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var DelayNodeDSP = require_DelayNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_utils();
    var toNumber = _require2.toNumber;
    var _require3 = require_ChannelCountMode();
    var MAX = _require3.MAX;
    var _require4 = require_AudioParamRate();
    var AUDIO_RATE = _require4.AUDIO_RATE;
    var DEFAULT_MAX_DELAY_TIME = 1;
    var DEFAULT_DELAY_TIME = 0;
    var DelayNode = (function(_AudioNode) {
      _inherits(DelayNode2, _AudioNode);
      function DelayNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, DelayNode2);
        var maxDelayTime = defaults(opts.maxDelayTime, DEFAULT_MAX_DELAY_TIME);
        var delayTime = defaults(opts.delayTime, DEFAULT_DELAY_TIME);
        maxDelayTime = Math.max(0, toNumber(maxDelayTime));
        delayTime = Math.min(delayTime, maxDelayTime);
        var _this = _possibleConstructorReturn(this, (DelayNode2.__proto__ || Object.getPrototypeOf(DelayNode2)).call(this, context, opts, {
          inputs: [1],
          outputs: [1],
          channelCount: 2,
          channelCountMode: MAX
        }));
        _this._maxDelayTime = maxDelayTime;
        _this._delayTime = _this.addParam(AUDIO_RATE, delayTime);
        _this.dspInit(_this._maxDelayTime);
        _this.dspUpdateKernel(1);
        return _this;
      }
      _createClass(DelayNode2, [{
        key: "getDelayTime",
        value: function getDelayTime() {
          return this._delayTime;
        }
        /**
         * @return {number}
         */
      }, {
        key: "getMaxDelayTime",
        value: function getMaxDelayTime() {
          return this._maxDelayTime;
        }
        /**
         * @param {number} numberOfChannels
         */
      }, {
        key: "channelDidUpdate",
        value: function channelDidUpdate(numberOfChannels) {
          this.dspUpdateKernel(numberOfChannels);
          this.outputs[0].setNumberOfChannels(numberOfChannels);
        }
        /**
         * @return {number}
         */
      }, {
        key: "getTailTime",
        value: function getTailTime() {
          return this._maxDelayTime;
        }
      }]);
      return DelayNode2;
    })(AudioNode);
    Object.assign(DelayNode.prototype, DelayNodeDSP);
    module.exports = DelayNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/DynamicsCompressorNode.js
var require_DynamicsCompressorNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/DynamicsCompressorNode.js"(exports, module) {
    "use strict";
    var DynamicsCompressorNodeDSP = {
      dspProcess: function dspProcess() {
        var outputBus = this.outputs[0].bus;
        outputBus.zeros();
        outputBus.sumFrom(this.inputs[0].bus);
      }
    };
    module.exports = DynamicsCompressorNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/DynamicsCompressorNode.js
var require_DynamicsCompressorNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/DynamicsCompressorNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var DynamicsCompressorNodeDSP = require_DynamicsCompressorNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_ChannelCountMode();
    var EXPLICIT = _require2.EXPLICIT;
    var _require3 = require_AudioParamRate();
    var CONTROL_RATE = _require3.CONTROL_RATE;
    var DEFAULT_THRESHOLD = -24;
    var DEFAULT_KNEE = 30;
    var DEFAULT_RATIO = 12;
    var DEFAULT_ATTACK = 3e-3;
    var DEFAULT_RELEASE = 0.25;
    var DynamicsCompressorNode = (function(_AudioNode) {
      _inherits(DynamicsCompressorNode2, _AudioNode);
      function DynamicsCompressorNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, DynamicsCompressorNode2);
        var threshold = defaults(opts.threshold, DEFAULT_THRESHOLD);
        var knee = defaults(opts.knee, DEFAULT_KNEE);
        var ratio = defaults(opts.ratio, DEFAULT_RATIO);
        var attack = defaults(opts.attack, DEFAULT_ATTACK);
        var release = defaults(opts.release, DEFAULT_RELEASE);
        var _this = _possibleConstructorReturn(this, (DynamicsCompressorNode2.__proto__ || Object.getPrototypeOf(DynamicsCompressorNode2)).call(this, context, opts, {
          inputs: [1],
          outputs: [2],
          channelCount: 2,
          channelCountMode: EXPLICIT
        }));
        _this._threshold = _this.addParam(CONTROL_RATE, threshold);
        _this._knee = _this.addParam(CONTROL_RATE, knee);
        _this._ratio = _this.addParam(CONTROL_RATE, ratio);
        _this._attack = _this.addParam(CONTROL_RATE, attack);
        _this._release = _this.addParam(CONTROL_RATE, release);
        return _this;
      }
      _createClass(DynamicsCompressorNode2, [{
        key: "getThreshold",
        value: function getThreshold() {
          return this._threshold;
        }
        /**
         * @param {AudioParam}
         */
      }, {
        key: "getKnee",
        value: function getKnee() {
          return this._knee;
        }
        /**
         * @param {AudioParam}
         */
      }, {
        key: "getRatio",
        value: function getRatio() {
          return this._ratio;
        }
        /**
         * @return {number}
         */
        /* istanbul ignore next */
      }, {
        key: "getReduction",
        value: function getReduction() {
          throw new TypeError("NOT YET IMPLEMENTED");
        }
        /**
         * @param {AudioParam}
         */
      }, {
        key: "getAttack",
        value: function getAttack() {
          return this._attack;
        }
        /**
         * @param {AudioParam}
         */
      }, {
        key: "getRelease",
        value: function getRelease() {
          return this._release;
        }
      }]);
      return DynamicsCompressorNode2;
    })(AudioNode);
    Object.assign(DynamicsCompressorNode.prototype, DynamicsCompressorNodeDSP);
    module.exports = DynamicsCompressorNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/GainNode.js
var require_GainNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/GainNode.js"(exports, module) {
    "use strict";
    var DSPAlgorithm = {};
    var GainNodeDSP = {
      dspProcess: function dspProcess() {
        var inputBus = this.inputs[0].bus;
        var outputBus = this.outputs[0].bus;
        if (inputBus.isSilent) {
          outputBus.zeros();
          return;
        }
        var gainParam = this._gain;
        if (gainParam.hasSampleAccurateValues()) {
          var _inputs = inputBus.getChannelData();
          var _outputs = outputBus.getMutableData();
          var gainValues = gainParam.getSampleAccurateValues();
          var _numberOfChannels = _inputs.length;
          var _dsp = selectAlgorithm(_numberOfChannels, 1e3);
          _dsp(_inputs, _outputs, gainValues, this.blockSize);
          return;
        }
        var gainValue = gainParam.getValue();
        if (gainValue === 0) {
          outputBus.zeros();
          return;
        }
        if (gainValue === 1) {
          outputBus.copyFrom(inputBus);
          return;
        }
        var inputs = inputBus.getChannelData();
        var outputs = outputBus.getMutableData();
        var numberOfChannels = outputs.length;
        var dsp = selectAlgorithm(numberOfChannels, 2e3);
        dsp(inputs, outputs, gainValue, this.blockSize);
      }
    };
    function selectAlgorithm(numberOfChannels, base2) {
      var algorithmIndex = numberOfChannels + base2;
      if (DSPAlgorithm[algorithmIndex]) {
        return DSPAlgorithm[algorithmIndex];
      }
      return DSPAlgorithm[base2];
    }
    DSPAlgorithm[1e3] = function(inputs, outputs, gainValues, blockSize) {
      var numberOfChannels = inputs.length;
      for (var ch = 0; ch < numberOfChannels; ch++) {
        for (var i = 0; i < blockSize; i++) {
          outputs[ch][i] = inputs[ch][i] * gainValues[i];
        }
      }
    };
    DSPAlgorithm[1001] = function(inputs, outputs, gainValues, blockSize) {
      var input = inputs[0];
      var output = outputs[0];
      for (var i = 0; i < blockSize; i++) {
        output[i] = input[i] * gainValues[i];
      }
    };
    DSPAlgorithm[1002] = function(inputs, outputs, gainValues, blockSize) {
      var inputL = inputs[0];
      var inputR = inputs[1];
      var outputL = outputs[0];
      var outputR = outputs[1];
      for (var i = 0; i < blockSize; i++) {
        outputL[i] = inputL[i] * gainValues[i];
        outputR[i] = inputR[i] * gainValues[i];
      }
    };
    DSPAlgorithm[2e3] = function(inputs, outputs, gainValue, blockSize) {
      var numberOfChannels = inputs.length;
      for (var ch = 0; ch < numberOfChannels; ch++) {
        for (var i = 0; i < blockSize; i++) {
          outputs[ch][i] = inputs[ch][i] * gainValue;
        }
      }
    };
    DSPAlgorithm[2001] = function(inputs, outputs, gainValue, blockSize) {
      var input = inputs[0];
      var output = outputs[0];
      for (var i = 0; i < blockSize; i++) {
        output[i] = input[i] * gainValue;
      }
    };
    DSPAlgorithm[2002] = function(inputs, outputs, gainValue, blockSize) {
      var inputL = inputs[0];
      var inputR = inputs[1];
      var outputL = outputs[0];
      var outputR = outputs[1];
      for (var i = 0; i < blockSize; i++) {
        outputL[i] = inputL[i] * gainValue;
        outputR[i] = inputR[i] * gainValue;
      }
    };
    module.exports = GainNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/GainNode.js
var require_GainNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/GainNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var GainNodeDSP = require_GainNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_ChannelCountMode();
    var MAX = _require2.MAX;
    var _require3 = require_AudioParamRate();
    var AUDIO_RATE = _require3.AUDIO_RATE;
    var DEFAULT_GAIN = 1;
    var GainNode = (function(_AudioNode) {
      _inherits(GainNode2, _AudioNode);
      function GainNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, GainNode2);
        var gain = defaults(opts.gain, DEFAULT_GAIN);
        var _this = _possibleConstructorReturn(this, (GainNode2.__proto__ || Object.getPrototypeOf(GainNode2)).call(this, context, opts, {
          inputs: [1],
          outputs: [1],
          channelCount: 2,
          channelCountMode: MAX
        }));
        _this._gain = _this.addParam(AUDIO_RATE, gain);
        return _this;
      }
      _createClass(GainNode2, [{
        key: "getGain",
        value: function getGain() {
          return this._gain;
        }
        /**
         * @param {number} numberOfChannels
         */
      }, {
        key: "channelDidUpdate",
        value: function channelDidUpdate(numberOfChannels) {
          this.outputs[0].setNumberOfChannels(numberOfChannels);
        }
      }]);
      return GainNode2;
    })(AudioNode);
    Object.assign(GainNode.prototype, GainNodeDSP);
    module.exports = GainNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/IIRFilterKernel.js
var require_IIRFilterKernel = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/IIRFilterKernel.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var IIRFilterKernel = (function() {
      function IIRFilterKernel2(feedforward, feedback) {
        _classCallCheck(this, IIRFilterKernel2);
        this.a = toCoefficient(feedback, feedback[0]);
        this.b = toCoefficient(feedforward, feedback[0]);
        this.x = new Float32Array(this.b.length);
        this.y = new Float32Array(this.a.length);
      }
      _createClass(IIRFilterKernel2, [{
        key: "process",
        value: function process2(input, output, inNumSamples) {
          var a = this.a;
          var b = this.b;
          var x = this.x;
          var y = this.y;
          var alen = this.a.length - 1;
          var blen = this.b.length;
          for (var i = 0; i < inNumSamples; i++) {
            x[blen - 1] = input[i];
            y[alen] = 0;
            for (var j = 0; j < blen; j++) {
              y[alen] += b[j] * x[j];
              x[j] = flushDenormalFloatToZero(x[j + 1]);
            }
            for (var _j = 0; _j < alen; _j++) {
              y[alen] -= a[_j] * y[_j];
              y[_j] = flushDenormalFloatToZero(y[_j + 1]);
            }
            output[i] = y[alen];
          }
        }
      }]);
      return IIRFilterKernel2;
    })();
    function toCoefficient(filter, a0) {
      var coeff = new Float32Array(filter.length);
      for (var i = 0, imax = coeff.length; i < imax; i++) {
        coeff[i] = filter[imax - i - 1] / a0;
      }
      return coeff;
    }
    function flushDenormalFloatToZero(f) {
      return Math.abs(f) < 1175494e-44 ? 0 : f;
    }
    module.exports = IIRFilterKernel;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/IIRFilterNode.js
var require_IIRFilterNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/IIRFilterNode.js"(exports, module) {
    "use strict";
    var IIRFilterKernel = require_IIRFilterKernel();
    var _require = require_FilterUtils();
    var getFilterResponse = _require.getFilterResponse;
    var IIRFilterNodeDSP = {
      dspInit: function dspInit() {
        this._kernels = [];
      },
      dspUpdateKernel: function dspUpdateKernel(numberOfChannels) {
        if (numberOfChannels < this._kernels.length) {
          this._kernels.splice(numberOfChannels);
        } else if (this._kernels.length < numberOfChannels) {
          while (numberOfChannels !== this._kernels.length) {
            this._kernels.push(new IIRFilterKernel(this._feedforward, this._feedback));
          }
        }
        switch (numberOfChannels) {
          case 1:
            this.dspProcess = this.dspProcess1;
            break;
          case 2:
            this.dspProcess = this.dspProcess2;
            break;
          default:
            this.dspProcess = this.dspProcessN;
            break;
        }
      },
      dspProcess1: function dspProcess1() {
        var inputs = this.inputs[0].bus.getChannelData();
        var outputs = this.outputs[0].bus.getMutableData();
        var kernels = this._kernels;
        kernels[0].process(inputs[0], outputs[0], this.blockSize);
      },
      dspProcess2: function dspProcess2() {
        var blockSize = this.blockSize;
        var inputs = this.inputs[0].bus.getChannelData();
        var outputs = this.outputs[0].bus.getMutableData();
        var kernels = this._kernels;
        kernels[0].process(inputs[0], outputs[0], blockSize);
        kernels[1].process(inputs[1], outputs[1], blockSize);
      },
      dspProcessN: function dspProcessN() {
        var blockSize = this.blockSize;
        var inputs = this.inputs[0].bus.getChannelData();
        var outputs = this.outputs[0].bus.getMutableData();
        var kernels = this._kernels;
        for (var i = 0, imax = kernels.length; i < imax; i++) {
          kernels[i].process(inputs[i], outputs[i], blockSize);
        }
      },
      dspGetFrequencyResponse: function dspGetFrequencyResponse(frequencyHz, magResponse, phaseResponse) {
        var b = this._feedforward;
        var a = this._feedback;
        getFilterResponse(b, a, frequencyHz, magResponse, phaseResponse, this.sampleRate);
      }
    };
    module.exports = IIRFilterNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/IIRFilterNode.js
var require_IIRFilterNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/IIRFilterNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var IIRFilterNodeDSP = require_IIRFilterNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_ChannelCountMode();
    var MAX = _require2.MAX;
    var IIRFilterNode = (function(_AudioNode) {
      _inherits(IIRFilterNode2, _AudioNode);
      function IIRFilterNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, IIRFilterNode2);
        var feedforward = defaults(opts.feedforward, [0]);
        var feedback = defaults(opts.feedback, [1]);
        var _this = _possibleConstructorReturn(this, (IIRFilterNode2.__proto__ || Object.getPrototypeOf(IIRFilterNode2)).call(this, context, opts, {
          inputs: [1],
          outputs: [1],
          channelCount: 2,
          channelCountMode: MAX
        }));
        _this._feedforward = feedforward;
        _this._feedback = feedback;
        _this.dspInit();
        _this.dspUpdateKernel(1);
        return _this;
      }
      _createClass(IIRFilterNode2, [{
        key: "getFrequencyResponse",
        value: function getFrequencyResponse(frequencyHz, magResponse, phaseResponse) {
          this.dspGetFrequencyResponse(frequencyHz, magResponse, phaseResponse);
        }
        /**
         * @return {Float32Array}
         */
      }, {
        key: "getFeedforward",
        value: function getFeedforward() {
          return this._feedforward;
        }
        /**
         * @return {Float32Array}
         */
      }, {
        key: "getFeedback",
        value: function getFeedback() {
          return this._feedback;
        }
        /**
         * @param {number} numberOfChannels
         */
      }, {
        key: "channelDidUpdate",
        value: function channelDidUpdate(numberOfChannels) {
          this.dspUpdateKernel(numberOfChannels);
          this.outputs[0].setNumberOfChannels(numberOfChannels);
        }
      }]);
      return IIRFilterNode2;
    })(AudioNode);
    Object.assign(IIRFilterNode.prototype, IIRFilterNodeDSP);
    module.exports = IIRFilterNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/PeriodicWave.js
var require_PeriodicWave = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/PeriodicWave.js"(exports, module) {
    "use strict";
    var WAVE_TABLE_LENGTH = 8192;
    var PeriodicWaveDSP = {
      dspInit: function dspInit() {
        this._waveTable = null;
      },
      dspBuildWaveTable: function dspBuildWaveTable() {
        if (this._waveTable !== null) {
          return this._waveTable;
        }
        var waveTable = new Float32Array(WAVE_TABLE_LENGTH + 1);
        var real = this._real;
        var imag = this._imag;
        var maxAbsValue = 0;
        var periodicWaveLength = Math.min(real.length, 16);
        for (var i = 0; i < WAVE_TABLE_LENGTH; i++) {
          var x = i / WAVE_TABLE_LENGTH * Math.PI * 2;
          for (var n = 1; n < periodicWaveLength; n++) {
            waveTable[i] += real[n] * Math.cos(n * x) + imag[n] * Math.sin(n * x);
          }
          maxAbsValue = Math.max(maxAbsValue, Math.abs(waveTable[i]));
        }
        if (!this._constants && maxAbsValue !== 1) {
          for (var _i = 0; _i < WAVE_TABLE_LENGTH; _i++) {
            waveTable[_i] *= maxAbsValue;
          }
        }
        waveTable[WAVE_TABLE_LENGTH] = waveTable[0];
        this._waveTable = waveTable;
        return waveTable;
      }
    };
    module.exports = PeriodicWaveDSP;
  }
});

// node_modules/web-audio-engine/lib/constants/OscillatorType.js
var require_OscillatorType = __commonJS({
  "node_modules/web-audio-engine/lib/constants/OscillatorType.js"(exports, module) {
    "use strict";
    module.exports = {
      SINE: "sine",
      SAWTOOTH: "sawtooth",
      TRIANGLE: "triangle",
      SQUARE: "square",
      CUSTOM: "custom"
    };
  }
});

// node_modules/web-audio-engine/lib/impl/PeriodicWave.js
var require_PeriodicWave2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/PeriodicWave.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var nmap = require_nmap();
    var PeriodicWaveDSP = require_PeriodicWave();
    var _require = require_OscillatorType();
    var SINE = _require.SINE;
    var SAWTOOTH = _require.SAWTOOTH;
    var TRIANGLE = _require.TRIANGLE;
    var SQUARE = _require.SQUARE;
    var CUSTOM = _require.CUSTOM;
    var PeriodicWave = (function() {
      function PeriodicWave2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, PeriodicWave2);
        var real = opts.real;
        var imag = opts.imag;
        var constraints = opts.constraints;
        this.context = context;
        this._real = real;
        this._imag = imag;
        this._constants = !!constraints;
        this._name = CUSTOM;
        this.dspInit();
      }
      _createClass(PeriodicWave2, [{
        key: "getReal",
        value: function getReal() {
          return this._real;
        }
        /**
         * @return {Float32Array}
         */
      }, {
        key: "getImag",
        value: function getImag() {
          return this._imag;
        }
        /**
         * @return {booleam}
         */
      }, {
        key: "getConstraints",
        value: function getConstraints() {
          return this._constants;
        }
        /**
         * @return {string}
         */
      }, {
        key: "getName",
        value: function getName() {
          return this._name;
        }
        /**
         * @return {Float32Array}
         */
      }, {
        key: "getWaveTable",
        value: function getWaveTable() {
          if (!this._waveTable) {
            this._waveTable = this.dspBuildWaveTable();
          }
          return this._waveTable;
        }
      }, {
        key: "generateBasicWaveform",
        value: function generateBasicWaveform(type) {
          var length = 512;
          switch (type) {
            case SINE:
              this._real = new Float32Array([0, 0]);
              this._imag = new Float32Array([0, 1]);
              this._name = SINE;
              break;
            case SAWTOOTH:
              this._real = new Float32Array(length);
              this._imag = new Float32Array(nmap(length, function(_, n) {
                return n === 0 ? 0 : Math.pow(-1, n + 1) * (2 / (n * Math.PI));
              }));
              this._name = SAWTOOTH;
              this.dspBuildWaveTable();
              break;
            case TRIANGLE:
              this._real = new Float32Array(length);
              this._imag = new Float32Array(nmap(length, function(_, n) {
                return n === 0 ? 0 : 8 * Math.sin(n * Math.PI / 2) / Math.pow(n * Math.PI, 2);
              }));
              this._name = TRIANGLE;
              this.dspBuildWaveTable();
              break;
            case SQUARE:
              this._real = new Float32Array(length);
              this._imag = new Float32Array(nmap(length, function(_, n) {
                return n === 0 ? 0 : 2 / (n * Math.PI) * (1 - Math.pow(-1, n));
              }));
              this._name = SQUARE;
              this.dspBuildWaveTable();
              break;
            default:
              this._real = new Float32Array([0]);
              this._imag = new Float32Array([0]);
              this._name = CUSTOM;
              this.dspBuildWaveTable();
              break;
          }
        }
      }]);
      return PeriodicWave2;
    })();
    Object.assign(PeriodicWave.prototype, PeriodicWaveDSP);
    module.exports = PeriodicWave;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/OscillatorNode.js
var require_OscillatorNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/OscillatorNode.js"(exports, module) {
    "use strict";
    var _require = require_OscillatorType();
    var SINE = _require.SINE;
    var OscillatorNodeDSP = {
      dspInit: function dspInit() {
        this._phase = 0;
      },
      dspProcess: function dspProcess() {
        var _this = this;
        var blockSize = this.blockSize;
        var quantumStartFrame = this.context.currentSampleFrame;
        var quantumEndFrame = quantumStartFrame + blockSize;
        var sampleOffset = Math.max(0, this._startFrame - quantumStartFrame);
        var fillToSample = Math.min(quantumEndFrame, this._stopFrame) - quantumStartFrame;
        var output = this.outputs[0].bus.getMutableData()[0];
        var writeIndex = 0;
        if (this._type === SINE) {
          writeIndex = this.dspSine(output, sampleOffset, fillToSample, this.sampleRate);
        } else {
          writeIndex = this.dspWave(output, sampleOffset, fillToSample, this.sampleRate);
        }
        if (this._stopFrame <= quantumStartFrame + writeIndex) {
          while (writeIndex < blockSize) {
            output[writeIndex++] = 0;
          }
          this.context.addPostProcess(function() {
            _this.outputs[0].bus.zeros();
            _this.outputs[0].disable();
            _this.dispatchEvent({ type: "ended" });
          });
        }
      },
      dspSine: function dspSine(output, writeIndex, blockSize, sampleRate) {
        var frequency = this._frequency;
        var detune = this._detune;
        var algorithm = frequency.hasSampleAccurateValues() * 2 + detune.hasSampleAccurateValues();
        var frequencyToPhaseIncr = 2 * Math.PI / sampleRate;
        var phase = this._phase;
        if (algorithm === 0) {
          var frequencyValue = frequency.getValue();
          var detuneValue = detune.getValue();
          var computedFrequency = frequencyValue * Math.pow(2, detuneValue / 1200);
          var phaseIncr = frequencyToPhaseIncr * computedFrequency;
          while (writeIndex < blockSize) {
            output[writeIndex++] = Math.sin(phase);
            phase += phaseIncr;
          }
        } else {
          var frequencyValues = frequency.getSampleAccurateValues();
          var detuneValues = detune.getSampleAccurateValues();
          while (writeIndex < blockSize) {
            var _frequencyValue = frequencyValues[writeIndex];
            var _detuneValue = detuneValues[writeIndex];
            var _computedFrequency = _frequencyValue * Math.pow(2, _detuneValue / 1200);
            output[writeIndex++] = Math.sin(phase);
            phase += frequencyToPhaseIncr * _computedFrequency;
          }
        }
        this._phase = phase;
        return writeIndex;
      },
      dspWave: function dspWave(output, writeIndex, blockSize, sampleRate) {
        var frequency = this._frequency;
        var detune = this._detune;
        var algorithm = frequency.hasSampleAccurateValues() * 2 + detune.hasSampleAccurateValues();
        var waveTable = this._waveTable;
        var waveTableLength = waveTable.length - 1;
        var frequencyToPhaseIncr = 1 / sampleRate;
        var phase = this._phase;
        if (algorithm === 0) {
          var frequencyValue = frequency.getValue();
          var detuneValue = detune.getValue();
          var computedFrequency = frequencyValue * Math.pow(2, detuneValue / 1200);
          var phaseIncr = frequencyToPhaseIncr * computedFrequency;
          while (writeIndex < blockSize) {
            var idx = phase * waveTableLength % waveTableLength;
            var v0 = waveTable[idx | 0];
            var v1 = waveTable[(idx | 0) + 1];
            output[writeIndex++] = v0 + idx % 1 * (v1 - v0);
            phase += phaseIncr;
          }
        } else {
          var frequencyValues = frequency.getSampleAccurateValues();
          var detuneValues = detune.getSampleAccurateValues();
          while (writeIndex < blockSize) {
            var _frequencyValue2 = frequencyValues[writeIndex];
            var _detuneValue2 = detuneValues[writeIndex];
            var _computedFrequency2 = _frequencyValue2 * Math.pow(2, _detuneValue2 / 1200);
            var _idx = phase * waveTableLength % waveTableLength;
            var _v = waveTable[_idx | 0];
            var _v2 = waveTable[(_idx | 0) + 1];
            output[writeIndex++] = _v + _idx % 1 * (_v2 - _v);
            phase += frequencyToPhaseIncr * _computedFrequency2;
          }
        }
        this._phase = phase;
        return writeIndex;
      }
    };
    module.exports = OscillatorNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/OscillatorNode.js
var require_OscillatorNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/OscillatorNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioScheduledSourceNode = require_AudioScheduledSourceNode();
    var PeriodicWave = require_PeriodicWave2();
    var OscillatorNodeDSP = require_OscillatorNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_utils();
    var toImpl = _require2.toImpl;
    var _require3 = require_AudioParamRate();
    var AUDIO_RATE = _require3.AUDIO_RATE;
    var _require4 = require_OscillatorType();
    var SINE = _require4.SINE;
    var SAWTOOTH = _require4.SAWTOOTH;
    var TRIANGLE = _require4.TRIANGLE;
    var SQUARE = _require4.SQUARE;
    var CUSTOM = _require4.CUSTOM;
    var DefaultPeriodicWaves = {};
    var allowedOscillatorTypes = [SINE, SAWTOOTH, TRIANGLE, SQUARE];
    var DEFAULT_TYPE = SINE;
    var DEFAULT_FREQUENCY = 440;
    var DEFAULT_DETUNE = 0;
    var OscillatorNode = (function(_AudioScheduledSource) {
      _inherits(OscillatorNode2, _AudioScheduledSource);
      function OscillatorNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, OscillatorNode2);
        var type = defaults(opts.type, DEFAULT_TYPE);
        var frequency = defaults(opts.frequency, DEFAULT_FREQUENCY);
        var detune = defaults(opts.detune, DEFAULT_DETUNE);
        var _this = _possibleConstructorReturn(this, (OscillatorNode2.__proto__ || Object.getPrototypeOf(OscillatorNode2)).call(this, context, opts));
        _this._frequency = _this.addParam(AUDIO_RATE, frequency);
        _this._detune = _this.addParam(AUDIO_RATE, detune);
        _this._type = type;
        _this._periodicWave = _this.buildPeriodicWave(_this._type);
        _this._waveTable = null;
        _this.dspInit();
        return _this;
      }
      _createClass(OscillatorNode2, [{
        key: "getType",
        value: function getType() {
          return this._type;
        }
        /**
         * @param {string} value
         */
      }, {
        key: "setType",
        value: function setType(value) {
          if (allowedOscillatorTypes.indexOf(value) !== -1) {
            this._type = value;
            this._periodicWave = this.buildPeriodicWave(value);
            this._waveTable = this._periodicWave.getWaveTable();
          }
        }
        /**
         * @param {AudioParam}
         */
      }, {
        key: "getFrequency",
        value: function getFrequency() {
          return this._frequency;
        }
        /**
         * @param {AudioParam}
         */
      }, {
        key: "getDetune",
        value: function getDetune() {
          return this._detune;
        }
        /**
         * @param {PeriodicWave} periodicWave
         */
      }, {
        key: "setPeriodicWave",
        value: function setPeriodicWave(periodicWave) {
          periodicWave = toImpl(periodicWave);
          if (periodicWave instanceof PeriodicWave) {
            this._type = CUSTOM;
            this._periodicWave = periodicWave;
            this._waveTable = this._periodicWave.getWaveTable();
          }
        }
        /**
         * @return {PeriodicWave}
         */
      }, {
        key: "getPeriodicWave",
        value: function getPeriodicWave() {
          return this._periodicWave;
        }
        /**
         * @param {string} type
         * @return {PeriodicWave}
         */
      }, {
        key: "buildPeriodicWave",
        value: function buildPeriodicWave(type) {
          var sampleRate = this.context.sampleRate;
          var key = type + ":" + sampleRate;
          if (!DefaultPeriodicWaves[key]) {
            var periodicWave = new PeriodicWave({ sampleRate }, { constraints: false });
            periodicWave.generateBasicWaveform(type);
            DefaultPeriodicWaves[key] = periodicWave;
          }
          return DefaultPeriodicWaves[key];
        }
      }]);
      return OscillatorNode2;
    })(AudioScheduledSourceNode);
    Object.assign(OscillatorNode.prototype, OscillatorNodeDSP);
    module.exports = OscillatorNode;
  }
});

// node_modules/web-audio-engine/lib/impl/BasePannerNode.js
var require_BasePannerNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/BasePannerNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_utils();
    var toNumber = _require2.toNumber;
    var _require3 = require_ChannelCountMode();
    var CLAMPED_MAX = _require3.CLAMPED_MAX;
    var EXPLICIT = _require3.EXPLICIT;
    var PanningModelTypes = ["equalpower", "HRTF"];
    var DistanceModelTypes = ["linear", "inverse", "exponential"];
    var DEFAULT_PANNING_MODEL = "equalpower";
    var DEFAULT_DISTANCE_MODEL = "inverse";
    var DEFAULT_REF_DISTANCE = 1;
    var DEFAULT_MAX_DISTANCE = 1e4;
    var DEFAULT_ROLLOFF_FACTOR = 1;
    var DEFAULT_CONE_INNER_ANGLE = 360;
    var DEFAULT_CONE_OUTER_ANGLE = 360;
    var DEFAULT_CONE_OUTER_GAIN = 0;
    var BasePannerNode = (function(_AudioNode) {
      _inherits(BasePannerNode2, _AudioNode);
      function BasePannerNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, BasePannerNode2);
        var panningModel = defaults(opts.panningModel, DEFAULT_PANNING_MODEL);
        var distanceModel = defaults(opts.distanceModel, DEFAULT_DISTANCE_MODEL);
        var refDistance = defaults(opts.refDistance, DEFAULT_REF_DISTANCE);
        var maxDistance = defaults(opts.maxDistance, DEFAULT_MAX_DISTANCE);
        var rolloffFactor = defaults(opts.rolloffFactor, DEFAULT_ROLLOFF_FACTOR);
        var coneInnerAngle = defaults(opts.coneInnerAngle, DEFAULT_CONE_INNER_ANGLE);
        var coneOuterAngle = defaults(opts.coneOuterAngle, DEFAULT_CONE_OUTER_ANGLE);
        var coneOuterGain = defaults(opts.coneOuterGain, DEFAULT_CONE_OUTER_GAIN);
        var _this = _possibleConstructorReturn(this, (BasePannerNode2.__proto__ || Object.getPrototypeOf(BasePannerNode2)).call(this, context, opts, {
          inputs: [1],
          outputs: [2],
          channelCount: 2,
          channelCountMode: CLAMPED_MAX,
          allowedMaxChannelCount: 2,
          allowedChannelCountMode: [CLAMPED_MAX, EXPLICIT]
        }));
        _this._panningModel = panningModel;
        _this._distanceModel = distanceModel;
        _this._refDistance = refDistance;
        _this._maxDistance = maxDistance;
        _this._rolloffFactor = rolloffFactor;
        _this._coneInnerAngle = coneInnerAngle;
        _this._coneOuterAngle = coneOuterAngle;
        _this._coneOuterGain = coneOuterGain;
        return _this;
      }
      _createClass(BasePannerNode2, [{
        key: "getPanningModel",
        value: function getPanningModel() {
          return this._panningModel;
        }
        /**
         * @param {string} value
         */
      }, {
        key: "setPanningModel",
        value: function setPanningModel(value) {
          if (PanningModelTypes.indexOf(value) !== -1) {
            this._panningModel = value;
          }
        }
        /**
         * @return {string}
         */
      }, {
        key: "getDistanceModel",
        value: function getDistanceModel() {
          return this._distanceModel;
        }
        /**
         * @param {string} value
         */
      }, {
        key: "setDistanceModel",
        value: function setDistanceModel(value) {
          if (DistanceModelTypes.indexOf(value) !== -1) {
            this._distanceModel = value;
          }
        }
        /**
         * @return {number}
         */
      }, {
        key: "getRefDistance",
        value: function getRefDistance() {
          return this._refDistance;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setRefDistance",
        value: function setRefDistance(value) {
          this._refDistance = toNumber(value);
        }
        /**
         * @return {number}
         */
      }, {
        key: "getMaxDistance",
        value: function getMaxDistance() {
          return this._maxDistance;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setMaxDistance",
        value: function setMaxDistance(value) {
          this._maxDistance = toNumber(value);
        }
        /**
         * @return {number}
         */
      }, {
        key: "getRolloffFactor",
        value: function getRolloffFactor() {
          return this._rolloffFactor;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setRolloffFactor",
        value: function setRolloffFactor(value) {
          this._rolloffFactor = toNumber(value);
        }
        /**
         * @return {number}
         */
      }, {
        key: "getConeInnerAngle",
        value: function getConeInnerAngle() {
          return this._coneInnerAngle;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setConeInnerAngle",
        value: function setConeInnerAngle(value) {
          this._coneInnerAngle = toNumber(value);
        }
        /**
         * @return {number}
         */
      }, {
        key: "getConeOuterAngle",
        value: function getConeOuterAngle() {
          return this._coneOuterAngle;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setConeOuterAngle",
        value: function setConeOuterAngle(value) {
          this._coneOuterAngle = toNumber(value);
        }
        /**
         * @return {number}
         */
      }, {
        key: "getConeOuterGain",
        value: function getConeOuterGain() {
          return this._coneOuterGain;
        }
        /**
         * @param {number} value
         */
      }, {
        key: "setConeOuterGain",
        value: function setConeOuterGain(value) {
          this._coneOuterGain = toNumber(value);
        }
      }]);
      return BasePannerNode2;
    })(AudioNode);
    module.exports = BasePannerNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/PannerNode.js
var require_PannerNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/PannerNode.js"(exports, module) {
    "use strict";
    var PannerNodeDSP = {
      dspProcess: function dspProcess() {
        var outputBus = this.outputs[0].bus;
        outputBus.zeros();
        outputBus.sumFrom(this.inputs[0].bus);
      }
    };
    module.exports = PannerNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/PannerNode.js
var require_PannerNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/PannerNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var BasePannerNode = require_BasePannerNode();
    var PannerNodeDSP = require_PannerNode();
    var PannerNode = (function(_BasePannerNode) {
      _inherits(PannerNode2, _BasePannerNode);
      function PannerNode2(context, opts) {
        _classCallCheck(this, PannerNode2);
        return _possibleConstructorReturn(this, (PannerNode2.__proto__ || Object.getPrototypeOf(PannerNode2)).call(this, context, opts));
      }
      _createClass(PannerNode2, [{
        key: "setPosition",
        value: function setPosition() {
          throw new TypeError("NOT YET IMPLEMENTED");
        }
        /**
         * @param {number} x
         * @param {number} y
         * @param {number} z
         */
        /* istanbul ignore next */
      }, {
        key: "setOrientation",
        value: function setOrientation() {
          throw new TypeError("NOT YET IMPLEMENTED");
        }
        /**
         * @param {number} x
         * @param {number} y
         * @param {number} z
         */
        /* istanbul ignore next */
      }, {
        key: "setVelocity",
        value: function setVelocity() {
          throw new TypeError("NOT YET IMPLEMENTED");
        }
      }]);
      return PannerNode2;
    })(BasePannerNode);
    Object.assign(PannerNode.prototype, PannerNodeDSP);
    module.exports = PannerNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/ScriptProcessorNode.js
var require_ScriptProcessorNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/ScriptProcessorNode.js"(exports, module) {
    "use strict";
    var AudioBuffer = require_AudioBuffer();
    var _require = require_utils();
    var fill = _require.fill;
    var ScriptProcessorNodeDSP = {
      dspInit: function dspInit() {
        this._eventItem = null;
        this._inputChannelData = null;
        this._outputChannelData = null;
        this._writeIndex = 0;
      },
      dspSetEventItem: function dspSetEventItem(eventItem) {
        var numberOfInputChannels = this.inputs[0].getNumberOfChannels();
        var numberOfOutputChannels = this.outputs[0].getNumberOfChannels();
        var inputBuffer = new AudioBuffer({
          numberOfChannels: numberOfInputChannels,
          length: this._bufferSize,
          sampleRate: this.sampleRate
        });
        var outputBuffer = new AudioBuffer({
          numberOfChannels: numberOfOutputChannels,
          length: this._bufferSize,
          sampleRate: this.sampleRate
        });
        eventItem.inputBuffer._impl = inputBuffer;
        eventItem.outputBuffer._impl = outputBuffer;
        this._inputChannelData = inputBuffer.audioData.channelData;
        this._outputChannelData = outputBuffer.audioData.channelData;
        this._eventItem = eventItem;
      },
      dspProcess: function dspProcess() {
        var _this = this;
        var blockSize = this.blockSize;
        var quantumStartFrame = this.context.currentSampleFrame;
        var quantumEndFrame = quantumStartFrame + blockSize;
        var inputs = this.inputs[0].bus.getChannelData();
        var outputs = this.outputs[0].bus.getMutableData();
        var inputChannelData = this._inputChannelData;
        var outputChannelData = this._outputChannelData;
        var numberOfInputChannels = inputs.length;
        var numberOfOutputChannels = outputs.length;
        var copyFrom = this._writeIndex;
        var copyTo = copyFrom + blockSize;
        for (var ch = 0; ch < numberOfInputChannels; ch++) {
          inputChannelData[ch].set(inputs[ch], copyFrom);
        }
        for (var _ch = 0; _ch < numberOfOutputChannels; _ch++) {
          outputs[_ch].set(outputChannelData[_ch].subarray(copyFrom, copyTo));
        }
        this._writeIndex += blockSize;
        if (this._writeIndex === this._bufferSize) {
          var playbackTime = quantumEndFrame / this.sampleRate;
          this.context.addPostProcess(function() {
            for (var _ch2 = 0; _ch2 < numberOfOutputChannels; _ch2++) {
              fill(outputChannelData[_ch2], 0);
            }
            _this._eventItem.playbackTime = playbackTime;
            _this.dispatchEvent(_this._eventItem);
          });
          this._writeIndex = 0;
        }
      }
    };
    module.exports = ScriptProcessorNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/ScriptProcessorNode.js
var require_ScriptProcessorNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/ScriptProcessorNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var ScriptProcessorNodeDSP = require_ScriptProcessorNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var clamp2 = _require.clamp;
    var _require2 = require_utils();
    var toPowerOfTwo = _require2.toPowerOfTwo;
    var toValidNumberOfChannels = _require2.toValidNumberOfChannels;
    var _require3 = require_ChannelCountMode();
    var EXPLICIT = _require3.EXPLICIT;
    var DEFAULT_BUFFER_SIZE = 1024;
    var DEFAULT_NUMBER_OF_INPUT_CHANNELS = 1;
    var DEFAULT_NUMBER_OF_OUTPUT_CHANNELS = 1;
    var MIN_BUFFER_SIZE = 256;
    var MAX_BUFFER_SIZE = 16384;
    var ScriptProcessorNode = (function(_AudioNode) {
      _inherits(ScriptProcessorNode2, _AudioNode);
      function ScriptProcessorNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, ScriptProcessorNode2);
        var bufferSize = defaults(opts.bufferSize, DEFAULT_BUFFER_SIZE);
        var numberOfInputChannels = defaults(opts.numberOfInputChannels, DEFAULT_NUMBER_OF_INPUT_CHANNELS);
        var numberOfOutputChannels = defaults(opts.numberOfOutputChannels, DEFAULT_NUMBER_OF_OUTPUT_CHANNELS);
        bufferSize = clamp2(bufferSize | 0, MIN_BUFFER_SIZE, MAX_BUFFER_SIZE);
        bufferSize = toPowerOfTwo(bufferSize, Math.ceil);
        numberOfInputChannels = toValidNumberOfChannels(numberOfInputChannels);
        numberOfOutputChannels = toValidNumberOfChannels(numberOfOutputChannels);
        var _this = _possibleConstructorReturn(this, (ScriptProcessorNode2.__proto__ || Object.getPrototypeOf(ScriptProcessorNode2)).call(this, context, opts, {
          inputs: [numberOfInputChannels],
          outputs: [numberOfOutputChannels],
          channelCount: numberOfInputChannels,
          channelCountMode: EXPLICIT,
          allowedMaxChannelCount: numberOfInputChannels,
          allowedMinChannelCount: numberOfInputChannels,
          allowedChannelCountMode: [EXPLICIT]
        }));
        _this._bufferSize = bufferSize;
        _this.enableOutputsIfNecessary();
        _this.dspInit();
        return _this;
      }
      _createClass(ScriptProcessorNode2, [{
        key: "getBufferSize",
        value: function getBufferSize() {
          return this._bufferSize;
        }
        /**
         * @return {object} eventItem
         */
      }, {
        key: "setEventItem",
        value: function setEventItem(eventItem) {
          this.dspSetEventItem(eventItem);
        }
        /**
         * @return {number}
         */
      }, {
        key: "getTailTime",
        value: function getTailTime() {
          return Infinity;
        }
      }]);
      return ScriptProcessorNode2;
    })(AudioNode);
    Object.assign(ScriptProcessorNode.prototype, ScriptProcessorNodeDSP);
    module.exports = ScriptProcessorNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/SpatialPannerNode.js
var require_SpatialPannerNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/SpatialPannerNode.js"(exports, module) {
    "use strict";
    var SpatialPannerNodeDSP = {
      dspProcess: function dspProcess() {
        var outputBus = this.outputs[0].bus;
        outputBus.zeros();
        outputBus.sumFrom(this.inputs[0].bus);
      }
    };
    module.exports = SpatialPannerNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/SpatialPannerNode.js
var require_SpatialPannerNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/SpatialPannerNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var BasePannerNode = require_BasePannerNode();
    var SpatialPannerNodeDSP = require_SpatialPannerNode();
    var _require = require_AudioParamRate();
    var AUDIO_RATE = _require.AUDIO_RATE;
    var SpatialPannerNode = (function(_BasePannerNode) {
      _inherits(SpatialPannerNode2, _BasePannerNode);
      function SpatialPannerNode2(context, opts) {
        _classCallCheck(this, SpatialPannerNode2);
        var _this = _possibleConstructorReturn(this, (SpatialPannerNode2.__proto__ || Object.getPrototypeOf(SpatialPannerNode2)).call(this, context, opts));
        _this._positionX = _this.addParam(AUDIO_RATE, 0);
        _this._positionY = _this.addParam(AUDIO_RATE, 0);
        _this._positionZ = _this.addParam(AUDIO_RATE, 0);
        _this._orientationX = _this.addParam(AUDIO_RATE, 0);
        _this._orientationY = _this.addParam(AUDIO_RATE, 0);
        _this._orientationZ = _this.addParam(AUDIO_RATE, 0);
        return _this;
      }
      _createClass(SpatialPannerNode2, [{
        key: "getPositionX",
        value: function getPositionX() {
          return this._positionX;
        }
        /**
         * @param {AudioParam}
         */
      }, {
        key: "getPositionY",
        value: function getPositionY() {
          return this._positionY;
        }
        /**
         * @param {AudioParam}
         */
      }, {
        key: "getPositionZ",
        value: function getPositionZ() {
          return this._positionZ;
        }
        /**
         * @param {AudioParam}
         */
      }, {
        key: "getOrientationX",
        value: function getOrientationX() {
          return this._positionX;
        }
        /**
         * @param {AudioParam}
         */
      }, {
        key: "getOrientationY",
        value: function getOrientationY() {
          return this._positionY;
        }
        /**
         * @param {AudioParam}
         */
      }, {
        key: "getOrientationZ",
        value: function getOrientationZ() {
          return this._positionZ;
        }
      }]);
      return SpatialPannerNode2;
    })(BasePannerNode);
    Object.assign(SpatialPannerNode.prototype, SpatialPannerNodeDSP);
    module.exports = SpatialPannerNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/StereoPannerNode.js
var require_StereoPannerNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/StereoPannerNode.js"(exports, module) {
    "use strict";
    var StereoPannerNodeDSP = {
      dspProcess: function dspProcess() {
        var inputBus = this.inputs[0].bus;
        var outputBus = this.outputs[0].bus;
        if (inputBus.isSilent) {
          outputBus.zeros();
          return;
        }
        var panParam = this._pan;
        if (panParam.hasSampleAccurateValues()) {
          this.dspSampleAccurateValues(inputBus, outputBus, panParam.getSampleAccurateValues(), this.blockSize);
        } else {
          this.dspStaticValue(inputBus, outputBus, panParam.getValue(), this.blockSize);
        }
      },
      dspSampleAccurateValues: function dspSampleAccurateValues(inputBus, outputBus, panValues, blockSize) {
        var outputs = outputBus.getMutableData();
        var numberOfChannels = inputBus.getNumberOfChannels();
        if (numberOfChannels === 1) {
          var input = inputBus.getChannelData()[0];
          for (var i = 0; i < blockSize; i++) {
            var panValue = Math.max(-1, Math.min(panValues[i], 1));
            var panRadian = (panValue * 0.5 + 0.5) * 0.5 * Math.PI;
            var gainL = Math.cos(panRadian);
            var gainR = Math.sin(panRadian);
            outputs[0][i] = input[i] * gainL;
            outputs[1][i] = input[i] * gainR;
          }
        } else {
          var inputs = inputBus.getChannelData();
          for (var _i = 0; _i < blockSize; _i++) {
            var _panValue = Math.max(-1, Math.min(panValues[_i], 1));
            var _panRadian = (_panValue <= 0 ? _panValue + 1 : _panValue) * 0.5 * Math.PI;
            var _gainL = Math.cos(_panRadian);
            var _gainR = Math.sin(_panRadian);
            if (_panValue <= 0) {
              outputs[0][_i] = inputs[0][_i] + inputs[1][_i] * _gainL;
              outputs[1][_i] = inputs[1][_i] * _gainR;
            } else {
              outputs[0][_i] = inputs[0][_i] * _gainL;
              outputs[1][_i] = inputs[1][_i] + inputs[0][_i] * _gainR;
            }
          }
        }
      },
      dspStaticValue: function dspStaticValue(inputBus, outputBus, panValue, blockSize) {
        var outputs = outputBus.getMutableData();
        var numberOfChannels = inputBus.getNumberOfChannels();
        panValue = Math.max(-1, Math.min(panValue, 1));
        if (numberOfChannels === 1) {
          var input = inputBus.getChannelData()[0];
          var panRadian = (panValue * 0.5 + 0.5) * 0.5 * Math.PI;
          var gainL = Math.cos(panRadian);
          var gainR = Math.sin(panRadian);
          for (var i = 0; i < blockSize; i++) {
            outputs[0][i] = input[i] * gainL;
            outputs[1][i] = input[i] * gainR;
          }
        } else {
          var inputs = inputBus.getChannelData();
          var _panRadian2 = (panValue <= 0 ? panValue + 1 : panValue) * 0.5 * Math.PI;
          var _gainL2 = Math.cos(_panRadian2);
          var _gainR2 = Math.sin(_panRadian2);
          if (panValue <= 0) {
            for (var _i2 = 0; _i2 < blockSize; _i2++) {
              outputs[0][_i2] = inputs[0][_i2] + inputs[1][_i2] * _gainL2;
              outputs[1][_i2] = inputs[1][_i2] * _gainR2;
            }
          } else {
            for (var _i3 = 0; _i3 < blockSize; _i3++) {
              outputs[0][_i3] = inputs[0][_i3] * _gainL2;
              outputs[1][_i3] = inputs[1][_i3] + inputs[0][_i3] * _gainR2;
            }
          }
        }
      }
    };
    module.exports = StereoPannerNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/StereoPannerNode.js
var require_StereoPannerNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/StereoPannerNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var BasePannerNode = require_BasePannerNode();
    var StereoPannerNodeDSP = require_StereoPannerNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_AudioParamRate();
    var AUDIO_RATE = _require2.AUDIO_RATE;
    var DEFAULT_PAN = 0;
    var StereoPannerNode = (function(_BasePannerNode) {
      _inherits(StereoPannerNode2, _BasePannerNode);
      function StereoPannerNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, StereoPannerNode2);
        var pan = defaults(opts.pan, DEFAULT_PAN);
        var _this = _possibleConstructorReturn(this, (StereoPannerNode2.__proto__ || Object.getPrototypeOf(StereoPannerNode2)).call(this, context, opts));
        _this._pan = _this.addParam(AUDIO_RATE, pan);
        return _this;
      }
      _createClass(StereoPannerNode2, [{
        key: "getPan",
        value: function getPan() {
          return this._pan;
        }
      }]);
      return StereoPannerNode2;
    })(BasePannerNode);
    Object.assign(StereoPannerNode.prototype, StereoPannerNodeDSP);
    module.exports = StereoPannerNode;
  }
});

// node_modules/web-audio-engine/lib/impl/dsp/WaveShaperNode.js
var require_WaveShaperNode = __commonJS({
  "node_modules/web-audio-engine/lib/impl/dsp/WaveShaperNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var WaveShaperNodeDSP = {
      dspInit: function dspInit() {
        this._kernels = [];
      },
      dspUpdateKernel: function dspUpdateKernel(curve, numberOfChannels) {
        if (curve === null) {
          numberOfChannels = 0;
        }
        if (numberOfChannels < this._kernels.length) {
          this._kernels.splice(numberOfChannels);
        } else if (this._kernels.length < numberOfChannels) {
          while (numberOfChannels !== this._kernels.length) {
            this._kernels.push(new WaveShaperKernel(this, this._kernels.length));
          }
        }
        switch (numberOfChannels) {
          case 0:
            this.dspProcess = this.dspProcess0;
            break;
          case 1:
            this.dspProcess = this.dspProcess1;
            break;
          case 2:
            this.dspProcess = this.dspProcess2;
            break;
          default:
            this.dspProcess = this.dspProcessN;
            break;
        }
      },
      dspProcess0: function dspProcess0() {
        this.outputs[0].bus.copyFrom(this.inputs[0].bus);
      },
      dspProcess1: function dspProcess1() {
        var inputBus = this.inputs[0].bus;
        var outputBus = this.outputs[0].bus;
        var inputs = inputBus.getChannelData();
        var outputs = outputBus.getMutableData();
        var kernels = this._kernels;
        kernels[0].process(inputs[0], outputs[0], this._curve, this.blockSize);
      },
      dspProcess2: function dspProcess2() {
        var inputBus = this.inputs[0].bus;
        var outputBus = this.outputs[0].bus;
        var inputs = inputBus.getChannelData();
        var outputs = outputBus.getMutableData();
        var blockSize = this.blockSize;
        var curve = this._curve;
        var kernels = this._kernels;
        kernels[0].process(inputs[0], outputs[0], curve, blockSize);
        kernels[1].process(inputs[1], outputs[1], curve, blockSize);
      },
      dspProcessN: function dspProcessN() {
        var inputBus = this.inputs[0].bus;
        var outputBus = this.outputs[0].bus;
        var inputs = inputBus.getChannelData();
        var outputs = outputBus.getMutableData();
        var blockSize = this.blockSize;
        var curve = this._curve;
        var kernels = this._kernels;
        for (var i = 0, imax = kernels.length; i < imax; i++) {
          kernels[i].process(inputs[i], outputs[i], curve, blockSize);
        }
      }
    };
    var WaveShaperKernel = (function() {
      function WaveShaperKernel2() {
        _classCallCheck(this, WaveShaperKernel2);
      }
      _createClass(WaveShaperKernel2, [{
        key: "process",
        value: function process2(input, output, curve, inNumSamples) {
          for (var i = 0; i < inNumSamples; i++) {
            var x = (Math.max(-1, Math.min(input[i], 1)) + 1) * 0.5;
            var ix = x * (curve.length - 1);
            var i0 = ix | 0;
            var i1 = i0 + 1;
            if (curve.length <= i1) {
              output[i] = curve[curve.length - 1];
            } else {
              output[i] = curve[i0] + ix % 1 * (curve[i1] - curve[i0]);
            }
          }
        }
      }]);
      return WaveShaperKernel2;
    })();
    module.exports = WaveShaperNodeDSP;
  }
});

// node_modules/web-audio-engine/lib/impl/WaveShaperNode.js
var require_WaveShaperNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/impl/WaveShaperNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode();
    var WaveShaperNodeDSP = require_WaveShaperNode();
    var _require = require_utils();
    var defaults = _require.defaults;
    var _require2 = require_ChannelCountMode();
    var MAX = _require2.MAX;
    var OverSampleTypes = ["none", "2x", "4x"];
    var DEFAULT_CURVE = null;
    var DEFAULT_OVERSAMPLE = "none";
    var WaveShaperNode = (function(_AudioNode) {
      _inherits(WaveShaperNode2, _AudioNode);
      function WaveShaperNode2(context) {
        var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        _classCallCheck(this, WaveShaperNode2);
        var curve = defaults(opts.curve, DEFAULT_CURVE);
        var overSample = defaults(opts.overSample, DEFAULT_OVERSAMPLE);
        var _this = _possibleConstructorReturn(this, (WaveShaperNode2.__proto__ || Object.getPrototypeOf(WaveShaperNode2)).call(this, context, opts, {
          inputs: [1],
          outputs: [1],
          channelCount: 2,
          channelCountMode: MAX
        }));
        _this._curve = curve;
        _this._overSample = overSample;
        _this.dspInit();
        _this.dspUpdateKernel(null, 1);
        return _this;
      }
      _createClass(WaveShaperNode2, [{
        key: "getCurve",
        value: function getCurve() {
          return this._curve;
        }
        /**
         * @param {Float32Array} value
         */
      }, {
        key: "setCurve",
        value: function setCurve(value) {
          if (value === null || value instanceof Float32Array) {
            this._curve = value;
            this.dspUpdateKernel(this._curve, this.outputs[0].getNumberOfChannels());
          }
        }
        /**
         * @return {boolean}
         */
      }, {
        key: "getOversample",
        value: function getOversample() {
          return this._overSample;
        }
        /**
         * @param {boolean} value
         */
      }, {
        key: "setOversample",
        value: function setOversample(value) {
          if (OverSampleTypes.indexOf(value) !== -1) {
            this._overSample = value;
          }
        }
        /**
         * @param {number} numberOfChannels
         */
      }, {
        key: "channelDidUpdate",
        value: function channelDidUpdate(numberOfChannels) {
          this.dspUpdateKernel(this._curve, numberOfChannels);
          this.outputs[0].setNumberOfChannels(numberOfChannels);
        }
      }]);
      return WaveShaperNode2;
    })(AudioNode);
    Object.assign(WaveShaperNode.prototype, WaveShaperNodeDSP);
    module.exports = WaveShaperNode;
  }
});

// node_modules/web-audio-engine/lib/impl/index.js
var require_impl = __commonJS({
  "node_modules/web-audio-engine/lib/impl/index.js"(exports, module) {
    "use strict";
    "use strict", module.exports = {
      AnalyserNode: require_AnalyserNode2(),
      AudioBuffer: require_AudioBuffer(),
      AudioBufferSourceNode: require_AudioBufferSourceNode2(),
      AudioContext: require_AudioContext(),
      AudioDestinationNode: require_AudioDestinationNode(),
      AudioListener: require_AudioListener(),
      AudioNode: require_AudioNode(),
      AudioParam: require_AudioParam2(),
      BiquadFilterNode: require_BiquadFilterNode2(),
      ChannelMergerNode: require_ChannelMergerNode2(),
      ChannelSplitterNode: require_ChannelSplitterNode2(),
      ConstantSourceNode: require_ConstantSourceNode2(),
      ConvolverNode: require_ConvolverNode2(),
      DelayNode: require_DelayNode2(),
      DynamicsCompressorNode: require_DynamicsCompressorNode2(),
      GainNode: require_GainNode2(),
      IIRFilterNode: require_IIRFilterNode2(),
      OscillatorNode: require_OscillatorNode2(),
      PannerNode: require_PannerNode2(),
      PeriodicWave: require_PeriodicWave2(),
      ScriptProcessorNode: require_ScriptProcessorNode2(),
      SpatialPannerNode: require_SpatialPannerNode2(),
      StereoPannerNode: require_StereoPannerNode2(),
      WaveShaperNode: require_WaveShaperNode2()
    };
  }
});

// node_modules/web-audio-engine/lib/api/EventTarget.js
var require_EventTarget2 = __commonJS({
  "node_modules/web-audio-engine/lib/api/EventTarget.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var EventTarget = (function() {
      function EventTarget2() {
        _classCallCheck(this, EventTarget2);
      }
      _createClass(EventTarget2, [{
        key: "addEventListener",
        value: function addEventListener(type, listener) {
          this._impl.addEventListener(type, listener);
        }
      }, {
        key: "removeEventListener",
        value: function removeEventListener(type, listener) {
          this._impl.removeEventListener(type, listener);
        }
      }]);
      return EventTarget2;
    })();
    module.exports = EventTarget;
  }
});

// node_modules/web-audio-engine/lib/api/AudioNode.js
var require_AudioNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/api/AudioNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var EventTarget = require_EventTarget2();
    var _require = require_utils();
    var defineProp = _require.defineProp;
    var AudioNode = (function(_EventTarget) {
      _inherits(AudioNode2, _EventTarget);
      function AudioNode2(context) {
        _classCallCheck(this, AudioNode2);
        var _this = _possibleConstructorReturn(this, (AudioNode2.__proto__ || Object.getPrototypeOf(AudioNode2)).call(this));
        defineProp(_this, "_context", context);
        defineProp(_this, "_impl", null);
        return _this;
      }
      _createClass(AudioNode2, [{
        key: "connect",
        value: function connect(destination, input, output) {
          this._impl.connect(destination._impl, input, output);
          if (destination instanceof AudioNode2) {
            return destination;
          }
        }
      }, {
        key: "disconnect",
        value: function disconnect() {
          this._impl.disconnect.apply(this._impl, arguments);
        }
      }, {
        key: "context",
        get: function get() {
          return this._context;
        }
      }, {
        key: "numberOfInputs",
        get: function get() {
          return this._impl.getNumberOfInputs();
        }
      }, {
        key: "numberOfOutputs",
        get: function get() {
          return this._impl.getNumberOfOutputs();
        }
      }, {
        key: "channelCount",
        get: function get() {
          return this._impl.getChannelCount();
        },
        set: function set(value) {
          this._impl.setChannelCount(value);
        }
      }, {
        key: "channelCountMode",
        get: function get() {
          return this._impl.getChannelCountMode();
        },
        set: function set(value) {
          this._impl.setChannelCountMode(value);
        }
      }, {
        key: "channelInterpretation",
        get: function get() {
          return this._impl.getChannelInterpretation();
        },
        set: function set(value) {
          return this._impl.setChannelInterpretation(value);
        }
      }]);
      return AudioNode2;
    })(EventTarget);
    module.exports = AudioNode;
  }
});

// node_modules/web-audio-engine/lib/api/AudioDestinationNode.js
var require_AudioDestinationNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/api/AudioDestinationNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode2();
    var AudioDestinationNode = (function(_AudioNode) {
      _inherits(AudioDestinationNode2, _AudioNode);
      function AudioDestinationNode2(context, impl) {
        _classCallCheck(this, AudioDestinationNode2);
        var _this = _possibleConstructorReturn(this, (AudioDestinationNode2.__proto__ || Object.getPrototypeOf(AudioDestinationNode2)).call(this, context));
        _this._impl = impl;
        return _this;
      }
      _createClass(AudioDestinationNode2, [{
        key: "maxChannelCount",
        get: function get() {
          return this._impl.getMaxChannelCount();
        }
      }]);
      return AudioDestinationNode2;
    })(AudioNode);
    module.exports = AudioDestinationNode;
  }
});

// node_modules/web-audio-engine/lib/api/AudioListener.js
var require_AudioListener2 = __commonJS({
  "node_modules/web-audio-engine/lib/api/AudioListener.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var _require = require_utils();
    var defineProp = _require.defineProp;
    var AudioListener = (function() {
      function AudioListener2(context, impl) {
        _classCallCheck(this, AudioListener2);
        defineProp(this, "_impl", impl);
      }
      _createClass(AudioListener2, [{
        key: "setPosition",
        value: function setPosition(x, y, z) {
          this._impl.setPosition(x, y, z);
        }
      }, {
        key: "setOrientation",
        value: function setOrientation(x, y, z, xUp, yUp, zUp) {
          this._impl.setOrientation(x, y, z, xUp, yUp, zUp);
        }
      }]);
      return AudioListener2;
    })();
    module.exports = AudioListener;
  }
});

// node_modules/web-audio-engine/lib/api/AudioBuffer.js
var require_AudioBuffer2 = __commonJS({
  "node_modules/web-audio-engine/lib/api/AudioBuffer.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var impl = require_impl();
    var _require = require_utils();
    var defineProp = _require.defineProp;
    var AudioBuffer = (function() {
      function AudioBuffer2(opts) {
        _classCallCheck(this, AudioBuffer2);
        defineProp(this, "_impl", new impl.AudioBuffer(opts));
      }
      _createClass(AudioBuffer2, [{
        key: "getChannelData",
        value: function getChannelData(channel) {
          return this._impl.getChannelData(channel);
        }
      }, {
        key: "copyFromChannel",
        value: function copyFromChannel(destination, channelNumber, startInChannel) {
          this._impl.copyFromChannel(destination, channelNumber, startInChannel);
        }
      }, {
        key: "copyToChannel",
        value: function copyToChannel(source, channelNumber, startInChannel) {
          this._impl.copyToChannel(source, channelNumber, startInChannel);
        }
      }, {
        key: "sampleRate",
        get: function get() {
          return this._impl.getSampleRate();
        }
      }, {
        key: "length",
        get: function get() {
          return this._impl.getLength();
        }
      }, {
        key: "duration",
        get: function get() {
          return this._impl.getDuration();
        }
      }, {
        key: "numberOfChannels",
        get: function get() {
          return this._impl.getNumberOfChannels();
        }
      }]);
      return AudioBuffer2;
    })();
    module.exports = AudioBuffer;
  }
});

// node_modules/web-audio-engine/lib/api/AudioScheduledSourceNode.js
var require_AudioScheduledSourceNode2 = __commonJS({
  "node_modules/web-audio-engine/lib/api/AudioScheduledSourceNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var AudioNode = require_AudioNode2();
    var AudioScheduledSourceNode = (function(_AudioNode) {
      _inherits(AudioScheduledSourceNode2, _AudioNode);
      function AudioScheduledSourceNode2() {
        _classCallCheck(this, AudioScheduledSourceNode2);
        return _possibleConstructorReturn(this, (AudioScheduledSourceNode2.__proto__ || Object.getPrototypeOf(AudioScheduledSourceNode2)).apply(this, arguments));
      }
      _createClass(AudioScheduledSourceNode2, [{
        key: "start",
        value: function start(when) {
          this._impl.start(when);
        }
      }, {
        key: "stop",
        value: function stop(when) {
          this._impl.stop(when);
        }
      }, {
        key: "onended",
        get: function get() {
          return this._impl.$onended;
        },
        set: function set(callback) {
          this._impl.replaceEventListener("ended", this._impl.$onended, callback);
          this._impl.$onended = callback;
        }
      }]);
      return AudioScheduledSourceNode2;
    })(AudioNode);
    module.exports = AudioScheduledSourceNode;
  }
});

// node_modules/web-audio-engine/lib/api/AudioParam.js
var require_AudioParam3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/AudioParam.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var _require = require_utils();
    var defineProp = _require.defineProp;
    var AudioParam = (function() {
      function AudioParam2(context, impl) {
        _classCallCheck(this, AudioParam2);
        defineProp(this, "_context", context);
        defineProp(this, "_impl", impl);
      }
      _createClass(AudioParam2, [{
        key: "setValueAtTime",
        value: function setValueAtTime(value, startTime) {
          this._impl.setValueAtTime(value, startTime);
          return this;
        }
      }, {
        key: "linearRampToValueAtTime",
        value: function linearRampToValueAtTime(value, endTime) {
          this._impl.linearRampToValueAtTime(value, endTime);
          return this;
        }
      }, {
        key: "exponentialRampToValueAtTime",
        value: function exponentialRampToValueAtTime(value, endTime) {
          this._impl.exponentialRampToValueAtTime(value, endTime);
          return this;
        }
      }, {
        key: "setTargetAtTime",
        value: function setTargetAtTime(target, startTime, timeConstant) {
          this._impl.setTargetAtTime(target, startTime, timeConstant);
          return this;
        }
      }, {
        key: "setValueCurveAtTime",
        value: function setValueCurveAtTime(values, startTime, duration) {
          this._impl.setValueCurveAtTime(values, startTime, duration);
          return this;
        }
      }, {
        key: "cancelScheduledValues",
        value: function cancelScheduledValues(startTime) {
          this._impl.cancelScheduledValues(startTime);
          return this;
        }
      }, {
        key: "value",
        get: function get() {
          return this._impl.getValue();
        },
        set: function set(value) {
          this._impl.setValue(value);
        }
      }, {
        key: "defaultValue",
        get: function get() {
          return this._impl.getDefaultValue();
        }
      }]);
      return AudioParam2;
    })();
    module.exports = AudioParam;
  }
});

// node_modules/web-audio-engine/lib/api/AudioBufferSourceNode.js
var require_AudioBufferSourceNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/AudioBufferSourceNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioScheduledSourceNode = require_AudioScheduledSourceNode2();
    var AudioParam = require_AudioParam3();
    var AudioBufferSourceNode = (function(_AudioScheduledSource) {
      _inherits(AudioBufferSourceNode2, _AudioScheduledSource);
      function AudioBufferSourceNode2(context, opts) {
        _classCallCheck(this, AudioBufferSourceNode2);
        var _this = _possibleConstructorReturn(this, (AudioBufferSourceNode2.__proto__ || Object.getPrototypeOf(AudioBufferSourceNode2)).call(this, context));
        _this._impl = new impl.AudioBufferSourceNode(context._impl, opts);
        _this._impl.$playbackRate = new AudioParam(context, _this._impl.getPlaybackRate());
        _this._impl.$detune = new AudioParam(context, _this._impl.getDetune());
        _this._impl.$buffer = null;
        _this._impl.$onended = null;
        if (opts && opts.buffer) {
          _this.buffer = opts.buffer;
        }
        return _this;
      }
      _createClass(AudioBufferSourceNode2, [{
        key: "start",
        value: function start(when, offset, duration) {
          this._impl.start(when, offset, duration);
        }
      }, {
        key: "buffer",
        get: function get() {
          return this._impl.$buffer;
        },
        set: function set(value) {
          this._impl.$buffer = value;
          this._impl.setBuffer(value);
        }
      }, {
        key: "playbackRate",
        get: function get() {
          return this._impl.$playbackRate;
        }
      }, {
        key: "detune",
        get: function get() {
          return this._impl.$detune;
        }
      }, {
        key: "loop",
        get: function get() {
          return this._impl.getLoop();
        },
        set: function set(value) {
          this._impl.setLoop(value);
        }
      }, {
        key: "loopStart",
        get: function get() {
          return this._impl.getLoopStart();
        },
        set: function set(value) {
          this._impl.setLoopStart(value);
        }
      }, {
        key: "loopEnd",
        get: function get() {
          return this._impl.getLoopEnd();
        },
        set: function set(value) {
          this._impl.setLoopEnd(value);
        }
      }]);
      return AudioBufferSourceNode2;
    })(AudioScheduledSourceNode);
    module.exports = AudioBufferSourceNode;
  }
});

// node_modules/web-audio-engine/lib/api/ScriptProcessorNode.js
var require_ScriptProcessorNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/ScriptProcessorNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var AudioBuffer = require_AudioBuffer2();
    var ScriptProcessorNode = (function(_AudioNode) {
      _inherits(ScriptProcessorNode2, _AudioNode);
      function ScriptProcessorNode2(context, opts) {
        _classCallCheck(this, ScriptProcessorNode2);
        var _this = _possibleConstructorReturn(this, (ScriptProcessorNode2.__proto__ || Object.getPrototypeOf(ScriptProcessorNode2)).call(this, context));
        _this._impl = new impl.ScriptProcessorNode(context._impl, opts);
        _this._impl.$onaudioprocess = null;
        _this._impl.setEventItem({
          type: "audioprocess",
          playbackTime: 0,
          inputBuffer: new AudioBuffer(),
          outputBuffer: new AudioBuffer()
        });
        return _this;
      }
      _createClass(ScriptProcessorNode2, [{
        key: "bufferSize",
        get: function get() {
          return this._impl.getBufferSize();
        }
      }, {
        key: "onaudioprocess",
        get: function get() {
          return this._impl.$onaudioprocess;
        },
        set: function set(callback) {
          this._impl.replaceEventListener("audioprocess", this._impl.$onaudioprocess, callback);
          this._impl.$onaudioprocess = callback;
        }
      }]);
      return ScriptProcessorNode2;
    })(AudioNode);
    module.exports = ScriptProcessorNode;
  }
});

// node_modules/web-audio-engine/lib/api/AnalyserNode.js
var require_AnalyserNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/AnalyserNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var AnalyserNode = (function(_AudioNode) {
      _inherits(AnalyserNode2, _AudioNode);
      function AnalyserNode2(context, opts) {
        _classCallCheck(this, AnalyserNode2);
        var _this = _possibleConstructorReturn(this, (AnalyserNode2.__proto__ || Object.getPrototypeOf(AnalyserNode2)).call(this, context));
        _this._impl = new impl.AnalyserNode(context._impl, opts);
        return _this;
      }
      _createClass(AnalyserNode2, [{
        key: "getFloatFrequencyData",
        value: function getFloatFrequencyData(array) {
          this._impl.getFloatFrequencyData(array);
        }
      }, {
        key: "getByteFrequencyData",
        value: function getByteFrequencyData(array) {
          this._impl.getByteFrequencyData(array);
        }
      }, {
        key: "getFloatTimeDomainData",
        value: function getFloatTimeDomainData(array) {
          this._impl.getFloatTimeDomainData(array);
        }
      }, {
        key: "getByteTimeDomainData",
        value: function getByteTimeDomainData(array) {
          this._impl.getByteTimeDomainData(array);
        }
      }, {
        key: "fftSize",
        get: function get() {
          return this._impl.getFftSize();
        },
        set: function set(value) {
          this._impl.setFftSize(value);
        }
      }, {
        key: "frequencyBinCount",
        get: function get() {
          return this._impl.getFrequencyBinCount();
        }
      }, {
        key: "minDecibels",
        get: function get() {
          return this._impl.getMinDecibels();
        },
        set: function set(value) {
          this._impl.setMinDecibels(value);
        }
      }, {
        key: "maxDecibels",
        get: function get() {
          return this._impl.getMaxDecibels();
        },
        set: function set(value) {
          this._impl.setMaxDecibels(value);
        }
      }, {
        key: "smoothingTimeConstant",
        get: function get() {
          return this._impl.getSmoothingTimeConstant();
        },
        set: function set(value) {
          this._impl.setSmoothingTimeConstant(value);
        }
      }]);
      return AnalyserNode2;
    })(AudioNode);
    module.exports = AnalyserNode;
  }
});

// node_modules/web-audio-engine/lib/api/GainNode.js
var require_GainNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/GainNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var AudioParam = require_AudioParam3();
    var GainNode = (function(_AudioNode) {
      _inherits(GainNode2, _AudioNode);
      function GainNode2(context, opts) {
        _classCallCheck(this, GainNode2);
        var _this = _possibleConstructorReturn(this, (GainNode2.__proto__ || Object.getPrototypeOf(GainNode2)).call(this, context));
        _this._impl = new impl.GainNode(context._impl, opts);
        _this._impl.$gain = new AudioParam(context, _this._impl.getGain());
        return _this;
      }
      _createClass(GainNode2, [{
        key: "gain",
        get: function get() {
          return this._impl.$gain;
        }
      }]);
      return GainNode2;
    })(AudioNode);
    module.exports = GainNode;
  }
});

// node_modules/web-audio-engine/lib/api/DelayNode.js
var require_DelayNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/DelayNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var AudioParam = require_AudioParam3();
    var DelayNode = (function(_AudioNode) {
      _inherits(DelayNode2, _AudioNode);
      function DelayNode2(context, opts) {
        _classCallCheck(this, DelayNode2);
        var _this = _possibleConstructorReturn(this, (DelayNode2.__proto__ || Object.getPrototypeOf(DelayNode2)).call(this, context));
        _this._impl = new impl.DelayNode(context._impl, opts);
        _this._impl.$delayTime = new AudioParam(context, _this._impl.getDelayTime());
        return _this;
      }
      _createClass(DelayNode2, [{
        key: "delayTime",
        get: function get() {
          return this._impl.$delayTime;
        }
      }]);
      return DelayNode2;
    })(AudioNode);
    module.exports = DelayNode;
  }
});

// node_modules/web-audio-engine/lib/api/BiquadFilterNode.js
var require_BiquadFilterNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/BiquadFilterNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var AudioParam = require_AudioParam3();
    var BiquadFilterNode = (function(_AudioNode) {
      _inherits(BiquadFilterNode2, _AudioNode);
      function BiquadFilterNode2(context, opts) {
        _classCallCheck(this, BiquadFilterNode2);
        var _this = _possibleConstructorReturn(this, (BiquadFilterNode2.__proto__ || Object.getPrototypeOf(BiquadFilterNode2)).call(this, context));
        _this._impl = new impl.BiquadFilterNode(context._impl, opts);
        _this._impl.$frequency = new AudioParam(context, _this._impl.getFrequency());
        _this._impl.$detune = new AudioParam(context, _this._impl.getDetune());
        _this._impl.$Q = new AudioParam(context, _this._impl.getQ());
        _this._impl.$gain = new AudioParam(context, _this._impl.getGain());
        return _this;
      }
      _createClass(BiquadFilterNode2, [{
        key: "getFrequencyResponse",
        value: function getFrequencyResponse(frequencyHz, magResponse, phaseResponse) {
          this._impl.getFrequencyResponse(frequencyHz, magResponse, phaseResponse);
        }
      }, {
        key: "type",
        get: function get() {
          return this._impl.getType();
        },
        set: function set(value) {
          this._impl.setType(value);
        }
      }, {
        key: "frequency",
        get: function get() {
          return this._impl.$frequency;
        }
      }, {
        key: "detune",
        get: function get() {
          return this._impl.$detune;
        }
      }, {
        key: "Q",
        get: function get() {
          return this._impl.$Q;
        }
      }, {
        key: "gain",
        get: function get() {
          return this._impl.$gain;
        }
      }]);
      return BiquadFilterNode2;
    })(AudioNode);
    module.exports = BiquadFilterNode;
  }
});

// node_modules/web-audio-engine/lib/api/IIRFilterNode.js
var require_IIRFilterNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/IIRFilterNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var IIRFilterNode = (function(_AudioNode) {
      _inherits(IIRFilterNode2, _AudioNode);
      function IIRFilterNode2(context, opts) {
        _classCallCheck(this, IIRFilterNode2);
        var _this = _possibleConstructorReturn(this, (IIRFilterNode2.__proto__ || Object.getPrototypeOf(IIRFilterNode2)).call(this, context));
        _this._impl = new impl.IIRFilterNode(context._impl, opts);
        return _this;
      }
      _createClass(IIRFilterNode2, [{
        key: "getFrequencyResponse",
        value: function getFrequencyResponse(frequencyHz, magResponse, phaseResponse) {
          this._impl.getFrequencyResponse(frequencyHz, magResponse, phaseResponse);
        }
      }]);
      return IIRFilterNode2;
    })(AudioNode);
    module.exports = IIRFilterNode;
  }
});

// node_modules/web-audio-engine/lib/api/WaveShaperNode.js
var require_WaveShaperNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/WaveShaperNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var WaveShaperNode = (function(_AudioNode) {
      _inherits(WaveShaperNode2, _AudioNode);
      function WaveShaperNode2(context, opts) {
        _classCallCheck(this, WaveShaperNode2);
        var _this = _possibleConstructorReturn(this, (WaveShaperNode2.__proto__ || Object.getPrototypeOf(WaveShaperNode2)).call(this, context));
        _this._impl = new impl.WaveShaperNode(context._impl, opts);
        return _this;
      }
      _createClass(WaveShaperNode2, [{
        key: "curve",
        get: function get() {
          return this._impl.getCurve();
        },
        set: function set(value) {
          this._impl.setCurve(value);
        }
      }, {
        key: "oversample",
        get: function get() {
          return this._impl.getOversample();
        },
        set: function set(value) {
          this._impl.setOversample(value);
        }
      }]);
      return WaveShaperNode2;
    })(AudioNode);
    module.exports = WaveShaperNode;
  }
});

// node_modules/web-audio-engine/lib/api/PannerNode.js
var require_PannerNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/PannerNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var PannerNode = (function(_AudioNode) {
      _inherits(PannerNode2, _AudioNode);
      function PannerNode2(context, opts) {
        _classCallCheck(this, PannerNode2);
        var _this = _possibleConstructorReturn(this, (PannerNode2.__proto__ || Object.getPrototypeOf(PannerNode2)).call(this, context));
        _this._impl = new impl.PannerNode(context._impl, opts);
        return _this;
      }
      _createClass(PannerNode2, [{
        key: "setPosition",
        value: function setPosition(x, y, z) {
          this._impl.setPosition(x, y, z);
        }
      }, {
        key: "setOrientation",
        value: function setOrientation(x, y, z) {
          this._impl.setOrientation(x, y, z);
        }
      }, {
        key: "setVelocity",
        value: function setVelocity(x, y, z) {
          this._impl.setVelocity(x, y, z);
        }
      }, {
        key: "panningModel",
        get: function get() {
          return this._impl.getPanningModel();
        },
        set: function set(value) {
          this._impl.setPanningModel(value);
        }
      }, {
        key: "distanceModel",
        get: function get() {
          return this._impl.getDistanceModel();
        },
        set: function set(value) {
          this._impl.setDistanceModel(value);
        }
      }, {
        key: "refDistance",
        get: function get() {
          return this._impl.getRefDistance();
        },
        set: function set(value) {
          this._impl.setRefDistance(value);
        }
      }, {
        key: "maxDistance",
        get: function get() {
          return this._impl.getMaxDistance();
        },
        set: function set(value) {
          this._impl.setMaxDistance(value);
        }
      }, {
        key: "rolloffFactor",
        get: function get() {
          return this._impl.getRolloffFactor();
        },
        set: function set(value) {
          this._impl.setRolloffFactor(value);
        }
      }, {
        key: "coneInnerAngle",
        get: function get() {
          return this._impl.getConeInnerAngle();
        },
        set: function set(value) {
          this._impl.setConeInnerAngle(value);
        }
      }, {
        key: "coneOuterAngle",
        get: function get() {
          return this._impl.getConeOuterAngle();
        },
        set: function set(value) {
          this._impl.setConeOuterAngle(value);
        }
      }, {
        key: "coneOuterGain",
        get: function get() {
          return this._impl.getConeOuterGain();
        },
        set: function set(value) {
          this._impl.setConeOuterGain(value);
        }
      }]);
      return PannerNode2;
    })(AudioNode);
    module.exports = PannerNode;
  }
});

// node_modules/web-audio-engine/lib/api/SpatialPannerNode.js
var require_SpatialPannerNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/SpatialPannerNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var AudioParam = require_AudioParam3();
    var SpatialPannerNode = (function(_AudioNode) {
      _inherits(SpatialPannerNode2, _AudioNode);
      function SpatialPannerNode2(context, opts) {
        _classCallCheck(this, SpatialPannerNode2);
        var _this = _possibleConstructorReturn(this, (SpatialPannerNode2.__proto__ || Object.getPrototypeOf(SpatialPannerNode2)).call(this, context));
        _this._impl = new impl.SpatialPannerNode(context._impl, opts);
        _this._impl.$positionX = new AudioParam(context, _this._impl.getPositionX());
        _this._impl.$positionY = new AudioParam(context, _this._impl.getPositionY());
        _this._impl.$positionZ = new AudioParam(context, _this._impl.getPositionZ());
        _this._impl.$orientationX = new AudioParam(context, _this._impl.getOrientationX());
        _this._impl.$orientationY = new AudioParam(context, _this._impl.getOrientationY());
        _this._impl.$orientationZ = new AudioParam(context, _this._impl.getOrientationZ());
        return _this;
      }
      _createClass(SpatialPannerNode2, [{
        key: "panningModel",
        get: function get() {
          return this._impl.getPanningModel();
        },
        set: function set(value) {
          this._impl.setPanningModel(value);
        }
      }, {
        key: "positionX",
        get: function get() {
          return this._impl.$positionX;
        }
      }, {
        key: "positionY",
        get: function get() {
          return this._impl.$positionY;
        }
      }, {
        key: "positionZ",
        get: function get() {
          return this._impl.$positionZ;
        }
      }, {
        key: "orientationX",
        get: function get() {
          return this._impl.$orientationX;
        }
      }, {
        key: "orientationY",
        get: function get() {
          return this._impl.$orientationY;
        }
      }, {
        key: "orientationZ",
        get: function get() {
          return this._impl.$orientationZ;
        }
      }, {
        key: "distanceModel",
        get: function get() {
          return this._impl.getDistanceModel();
        },
        set: function set(value) {
          this._impl.setDistanceModel(value);
        }
      }, {
        key: "refDistance",
        get: function get() {
          return this._impl.getRefDistance();
        },
        set: function set(value) {
          this._impl.setRefDistance(value);
        }
      }, {
        key: "maxDistance",
        get: function get() {
          return this._impl.getMaxDistance();
        },
        set: function set(value) {
          this._impl.setMaxDistance(value);
        }
      }, {
        key: "rolloffFactor",
        get: function get() {
          return this._impl.getRolloffFactor();
        },
        set: function set(value) {
          this._impl.setRolloffFactor(value);
        }
      }, {
        key: "coneInnerAngle",
        get: function get() {
          return this._impl.getConeInnerAngle();
        },
        set: function set(value) {
          this._impl.setConeInnerAngle(value);
        }
      }, {
        key: "coneOuterAngle",
        get: function get() {
          return this._impl.getConeOuterAngle();
        },
        set: function set(value) {
          this._impl.setConeOuterAngle(value);
        }
      }, {
        key: "coneOuterGain",
        get: function get() {
          return this._impl.getConeOuterGain();
        },
        set: function set(value) {
          this._impl.setConeOuterGain(value);
        }
      }]);
      return SpatialPannerNode2;
    })(AudioNode);
    module.exports = SpatialPannerNode;
  }
});

// node_modules/web-audio-engine/lib/api/StereoPannerNode.js
var require_StereoPannerNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/StereoPannerNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var AudioParam = require_AudioParam3();
    var StereoPannerNode = (function(_AudioNode) {
      _inherits(StereoPannerNode2, _AudioNode);
      function StereoPannerNode2(context, opts) {
        _classCallCheck(this, StereoPannerNode2);
        var _this = _possibleConstructorReturn(this, (StereoPannerNode2.__proto__ || Object.getPrototypeOf(StereoPannerNode2)).call(this, context));
        _this._impl = new impl.StereoPannerNode(context._impl, opts);
        _this._impl.$pan = new AudioParam(context, _this._impl.getPan());
        return _this;
      }
      _createClass(StereoPannerNode2, [{
        key: "pan",
        get: function get() {
          return this._impl.$pan;
        }
      }]);
      return StereoPannerNode2;
    })(AudioNode);
    module.exports = StereoPannerNode;
  }
});

// node_modules/web-audio-engine/lib/api/ConvolverNode.js
var require_ConvolverNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/ConvolverNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var ConvolverNode = (function(_AudioNode) {
      _inherits(ConvolverNode2, _AudioNode);
      function ConvolverNode2(context, opts) {
        _classCallCheck(this, ConvolverNode2);
        var _this = _possibleConstructorReturn(this, (ConvolverNode2.__proto__ || Object.getPrototypeOf(ConvolverNode2)).call(this, context));
        _this._impl = new impl.ConvolverNode(context._impl, opts);
        _this._impl.$buffer = null;
        if (opts && opts.buffer) {
          _this.buffer = opts.buffer;
        }
        return _this;
      }
      _createClass(ConvolverNode2, [{
        key: "buffer",
        get: function get() {
          return this._impl.$buffer;
        },
        set: function set(value) {
          this._impl.$buffer = value;
          this._impl.setBuffer(value);
        }
      }, {
        key: "normalize",
        get: function get() {
          return this._impl.getNormalize();
        },
        set: function set(value) {
          this._impl.setNormalize(value);
        }
      }]);
      return ConvolverNode2;
    })(AudioNode);
    module.exports = ConvolverNode;
  }
});

// node_modules/web-audio-engine/lib/api/ConstantSourceNode.js
var require_ConstantSourceNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/ConstantSourceNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioScheduledSourceNode = require_AudioScheduledSourceNode2();
    var AudioParam = require_AudioParam3();
    var ConstantSourceNode = (function(_AudioScheduledSource) {
      _inherits(ConstantSourceNode2, _AudioScheduledSource);
      function ConstantSourceNode2(context, opts) {
        _classCallCheck(this, ConstantSourceNode2);
        var _this = _possibleConstructorReturn(this, (ConstantSourceNode2.__proto__ || Object.getPrototypeOf(ConstantSourceNode2)).call(this, context));
        _this._impl = new impl.ConstantSourceNode(context._impl, opts);
        _this._impl.$offset = new AudioParam(context, _this._impl.getOffset());
        _this._impl.$onended = null;
        return _this;
      }
      _createClass(ConstantSourceNode2, [{
        key: "offset",
        get: function get() {
          return this._impl.$offset;
        }
      }]);
      return ConstantSourceNode2;
    })(AudioScheduledSourceNode);
    module.exports = ConstantSourceNode;
  }
});

// node_modules/web-audio-engine/lib/api/ChannelSplitterNode.js
var require_ChannelSplitterNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/ChannelSplitterNode.js"(exports, module) {
    "use strict";
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var ChannelSplitterNode = (function(_AudioNode) {
      _inherits(ChannelSplitterNode2, _AudioNode);
      function ChannelSplitterNode2(context, opts) {
        _classCallCheck(this, ChannelSplitterNode2);
        var _this = _possibleConstructorReturn(this, (ChannelSplitterNode2.__proto__ || Object.getPrototypeOf(ChannelSplitterNode2)).call(this, context));
        _this._impl = new impl.ChannelSplitterNode(context._impl, opts);
        return _this;
      }
      return ChannelSplitterNode2;
    })(AudioNode);
    module.exports = ChannelSplitterNode;
  }
});

// node_modules/web-audio-engine/lib/api/ChannelMergerNode.js
var require_ChannelMergerNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/ChannelMergerNode.js"(exports, module) {
    "use strict";
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var ChannelMergerNode = (function(_AudioNode) {
      _inherits(ChannelMergerNode2, _AudioNode);
      function ChannelMergerNode2(context, opts) {
        _classCallCheck(this, ChannelMergerNode2);
        var _this = _possibleConstructorReturn(this, (ChannelMergerNode2.__proto__ || Object.getPrototypeOf(ChannelMergerNode2)).call(this, context));
        _this._impl = new impl.ChannelMergerNode(context._impl, opts);
        return _this;
      }
      return ChannelMergerNode2;
    })(AudioNode);
    module.exports = ChannelMergerNode;
  }
});

// node_modules/web-audio-engine/lib/api/DynamicsCompressorNode.js
var require_DynamicsCompressorNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/DynamicsCompressorNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioNode = require_AudioNode2();
    var AudioParam = require_AudioParam3();
    var DynamicsCompressorNode = (function(_AudioNode) {
      _inherits(DynamicsCompressorNode2, _AudioNode);
      function DynamicsCompressorNode2(context, opts) {
        _classCallCheck(this, DynamicsCompressorNode2);
        var _this = _possibleConstructorReturn(this, (DynamicsCompressorNode2.__proto__ || Object.getPrototypeOf(DynamicsCompressorNode2)).call(this, context));
        _this._impl = new impl.DynamicsCompressorNode(context._impl, opts);
        _this._impl.$threshold = new AudioParam(context, _this._impl.getThreshold());
        _this._impl.$knee = new AudioParam(context, _this._impl.getKnee());
        _this._impl.$ratio = new AudioParam(context, _this._impl.getRatio());
        _this._impl.$attack = new AudioParam(context, _this._impl.getAttack());
        _this._impl.$release = new AudioParam(context, _this._impl.getRelease());
        return _this;
      }
      _createClass(DynamicsCompressorNode2, [{
        key: "threshold",
        get: function get() {
          return this._impl.$threshold;
        }
      }, {
        key: "knee",
        get: function get() {
          return this._impl.$knee;
        }
      }, {
        key: "ratio",
        get: function get() {
          return this._impl.$ratio;
        }
      }, {
        key: "reduction",
        get: function get() {
          return this._impl.getReduction();
        }
      }, {
        key: "attack",
        get: function get() {
          return this._impl.$attack;
        }
      }, {
        key: "release",
        get: function get() {
          return this._impl.$release;
        }
      }]);
      return DynamicsCompressorNode2;
    })(AudioNode);
    module.exports = DynamicsCompressorNode;
  }
});

// node_modules/web-audio-engine/lib/api/OscillatorNode.js
var require_OscillatorNode3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/OscillatorNode.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var AudioScheduledSourceNode = require_AudioScheduledSourceNode2();
    var AudioParam = require_AudioParam3();
    var OscillatorNode = (function(_AudioScheduledSource) {
      _inherits(OscillatorNode2, _AudioScheduledSource);
      function OscillatorNode2(context, opts) {
        _classCallCheck(this, OscillatorNode2);
        var _this = _possibleConstructorReturn(this, (OscillatorNode2.__proto__ || Object.getPrototypeOf(OscillatorNode2)).call(this, context));
        _this._impl = new impl.OscillatorNode(context._impl, opts);
        _this._impl.$frequency = new AudioParam(context, _this._impl.getFrequency());
        _this._impl.$detune = new AudioParam(context, _this._impl.getDetune());
        _this._impl.$onended = null;
        if (opts && opts.periodicWave) {
          _this.setPeriodicWave(opts.periodicWave);
        }
        return _this;
      }
      _createClass(OscillatorNode2, [{
        key: "setPeriodicWave",
        value: function setPeriodicWave(periodicWave) {
          this._impl.setPeriodicWave(periodicWave);
        }
      }, {
        key: "type",
        get: function get() {
          return this._impl.getType();
        },
        set: function set(value) {
          this._impl.setType(value);
        }
      }, {
        key: "frequency",
        get: function get() {
          return this._impl.$frequency;
        }
      }, {
        key: "detune",
        get: function get() {
          return this._impl.$detune;
        }
      }]);
      return OscillatorNode2;
    })(AudioScheduledSourceNode);
    module.exports = OscillatorNode;
  }
});

// node_modules/web-audio-engine/lib/api/PeriodicWave.js
var require_PeriodicWave3 = __commonJS({
  "node_modules/web-audio-engine/lib/api/PeriodicWave.js"(exports, module) {
    "use strict";
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var impl = require_impl();
    var _require = require_utils();
    var defineProp = _require.defineProp;
    var PeriodicWave = function PeriodicWave2(context, opts) {
      _classCallCheck(this, PeriodicWave2);
      defineProp(this, "_impl", new impl.PeriodicWave(context._impl, opts));
    };
    module.exports = PeriodicWave;
  }
});

// node_modules/is-mp3/index.js
var require_is_mp3 = __commonJS({
  "node_modules/is-mp3/index.js"(exports, module) {
    "use strict";
    module.exports = function(buf) {
      if (!buf || buf.length < 3) {
        return false;
      }
      return buf[0] === 73 && buf[1] === 68 && buf[2] === 51 || buf[0] === 255 && (buf[1] === 251 || buf[1] === 250);
    };
  }
});

// node_modules/is-wav/index.js
var require_is_wav = __commonJS({
  "node_modules/is-wav/index.js"(exports, module) {
    "use strict";
    module.exports = function(buf) {
      if (!buf || buf.length < 12) {
        return false;
      }
      return buf[0] === 82 && buf[1] === 73 && buf[2] === 70 && buf[3] === 70 && buf[8] === 87 && buf[9] === 65 && buf[10] === 86 && buf[11] === 69;
    };
  }
});

// node_modules/is-ogg/index.js
var require_is_ogg = __commonJS({
  "node_modules/is-ogg/index.js"(exports, module) {
    "use strict";
    module.exports = function(buf) {
      if (!buf || buf.length < 4) {
        return false;
      }
      return buf[0] === 79 && buf[1] === 103 && buf[2] === 103 && buf[3] === 83;
    };
  }
});

// node_modules/is-flac/index.js
var require_is_flac = __commonJS({
  "node_modules/is-flac/index.js"(exports, module) {
    "use strict";
    module.exports = function(buf) {
      if (!buf || buf.length < 4) {
        return false;
      }
      return buf[0] === 102 && buf[1] === 76 && buf[2] === 97 && buf[3] === 67;
    };
  }
});

// node_modules/is-m4a/index.js
var require_is_m4a = __commonJS({
  "node_modules/is-m4a/index.js"(exports, module) {
    "use strict";
    module.exports = function(buf) {
      if (!buf || buf.length < 8) {
        return false;
      }
      return buf[4] === 102 && buf[5] === 116 && buf[6] === 121 && buf[7] === 112 || buf[0] === 77 && buf[1] === 52 && buf[2] === 65 && buf[3] === 32;
    };
  }
});

// node_modules/audio-type/index.js
var require_audio_type = __commonJS({
  "node_modules/audio-type/index.js"(exports, module) {
    "use strict";
    module.exports = function(buf) {
      if (!buf) {
        return false;
      }
      if (require_is_mp3()(buf)) {
        return "mp3";
      }
      if (require_is_wav()(buf)) {
        return "wav";
      }
      if (require_is_ogg()(buf)) {
        return "oga";
      }
      if (require_is_flac()(buf)) {
        return "flac";
      }
      if (require_is_m4a()(buf)) {
        return "m4a";
      }
      return false;
    };
  }
});

// node_modules/wav-decoder/index.js
var require_wav_decoder = __commonJS({
  "node_modules/wav-decoder/index.js"(exports, module) {
    "use strict";
    var formats = {
      1: "lpcm",
      3: "lpcm"
    };
    function decodeSync(buffer, opts) {
      opts = opts || {};
      if (global.Buffer && buffer instanceof global.Buffer) {
        buffer = Uint8Array.from(buffer).buffer;
      }
      var dataView = new DataView(buffer);
      var reader = createReader(dataView);
      if (reader.string(4) !== "RIFF") {
        throw new TypeError("Invalid WAV file");
      }
      reader.uint32();
      if (reader.string(4) !== "WAVE") {
        throw new TypeError("Invalid WAV file");
      }
      var format = null;
      var audioData = null;
      do {
        var chunkType = reader.string(4);
        var chunkSize = reader.uint32();
        switch (chunkType) {
          case "fmt ":
            format = decodeFormat(reader, chunkSize);
            if (format instanceof Error) {
              throw format;
            }
            break;
          case "data":
            audioData = decodeData(reader, chunkSize, format, opts);
            if (audioData instanceof Error) {
              throw audioData;
            }
            break;
          default:
            reader.skip(chunkSize);
            break;
        }
      } while (audioData === null);
      return audioData;
    }
    function decode(buffer, opts) {
      return new Promise(function(resolve) {
        resolve(decodeSync(buffer, opts));
      });
    }
    function decodeFormat(reader, chunkSize) {
      var formatId = reader.uint16();
      if (!formats.hasOwnProperty(formatId)) {
        return new TypeError("Unsupported format in WAV file: 0x" + formatId.toString(16));
      }
      var format = {
        formatId,
        floatingPoint: formatId === 3,
        numberOfChannels: reader.uint16(),
        sampleRate: reader.uint32(),
        byteRate: reader.uint32(),
        blockSize: reader.uint16(),
        bitDepth: reader.uint16()
      };
      reader.skip(chunkSize - 16);
      return format;
    }
    function decodeData(reader, chunkSize, format, opts) {
      chunkSize = Math.min(chunkSize, reader.remain());
      var length = Math.floor(chunkSize / format.blockSize);
      var numberOfChannels = format.numberOfChannels;
      var sampleRate = format.sampleRate;
      var channelData = new Array(numberOfChannels);
      for (var ch = 0; ch < numberOfChannels; ch++) {
        channelData[ch] = new Float32Array(length);
      }
      var retVal = readPCM(reader, channelData, length, format, opts);
      if (retVal instanceof Error) {
        return retVal;
      }
      return {
        numberOfChannels,
        length,
        sampleRate,
        channelData
      };
    }
    function readPCM(reader, channelData, length, format, opts) {
      var bitDepth = format.bitDepth;
      var decoderOption = format.floatingPoint ? "f" : opts.symmetric ? "s" : "";
      var methodName = "pcm" + bitDepth + decoderOption;
      if (!reader[methodName]) {
        return new TypeError("Not supported bit depth: " + format.bitDepth);
      }
      var read = reader[methodName].bind(reader);
      var numberOfChannels = format.numberOfChannels;
      for (var i = 0; i < length; i++) {
        for (var ch = 0; ch < numberOfChannels; ch++) {
          channelData[ch][i] = read();
        }
      }
      return null;
    }
    function createReader(dataView) {
      var pos = 0;
      return {
        remain: function() {
          return dataView.byteLength - pos;
        },
        skip: function(n) {
          pos += n;
        },
        uint8: function() {
          var data = dataView.getUint8(pos, true);
          pos += 1;
          return data;
        },
        int16: function() {
          var data = dataView.getInt16(pos, true);
          pos += 2;
          return data;
        },
        uint16: function() {
          var data = dataView.getUint16(pos, true);
          pos += 2;
          return data;
        },
        uint32: function() {
          var data = dataView.getUint32(pos, true);
          pos += 4;
          return data;
        },
        string: function(n) {
          var data = "";
          for (var i = 0; i < n; i++) {
            data += String.fromCharCode(this.uint8());
          }
          return data;
        },
        pcm8: function() {
          var data = dataView.getUint8(pos) - 128;
          pos += 1;
          return data < 0 ? data / 128 : data / 127;
        },
        pcm8s: function() {
          var data = dataView.getUint8(pos) - 127.5;
          pos += 1;
          return data / 127.5;
        },
        pcm16: function() {
          var data = dataView.getInt16(pos, true);
          pos += 2;
          return data < 0 ? data / 32768 : data / 32767;
        },
        pcm16s: function() {
          var data = dataView.getInt16(pos, true);
          pos += 2;
          return data / 32768;
        },
        pcm24: function() {
          var x0 = dataView.getUint8(pos + 0);
          var x1 = dataView.getUint8(pos + 1);
          var x2 = dataView.getUint8(pos + 2);
          var xx = x0 + (x1 << 8) + (x2 << 16);
          var data = xx > 8388608 ? xx - 16777216 : xx;
          pos += 3;
          return data < 0 ? data / 8388608 : data / 8388607;
        },
        pcm24s: function() {
          var x0 = dataView.getUint8(pos + 0);
          var x1 = dataView.getUint8(pos + 1);
          var x2 = dataView.getUint8(pos + 2);
          var xx = x0 + (x1 << 8) + (x2 << 16);
          var data = xx > 8388608 ? xx - 16777216 : xx;
          pos += 3;
          return data / 8388608;
        },
        pcm32: function() {
          var data = dataView.getInt32(pos, true);
          pos += 4;
          return data < 0 ? data / 2147483648 : data / 2147483647;
        },
        pcm32s: function() {
          var data = dataView.getInt32(pos, true);
          pos += 4;
          return data / 2147483648;
        },
        pcm32f: function() {
          var data = dataView.getFloat32(pos, true);
          pos += 4;
          return data;
        },
        pcm64f: function() {
          var data = dataView.getFloat64(pos, true);
          pos += 8;
          return data;
        }
      };
    }
    module.exports.decode = decode;
    module.exports.decode.sync = decodeSync;
  }
});

// node_modules/web-audio-engine/lib/utils/DecoderUtils.js
var require_DecoderUtils = __commonJS({
  "node_modules/web-audio-engine/lib/utils/DecoderUtils.js"(exports, module) {
    "use strict";
    var nmap = require_nmap();
    var AudioDataUtils = require_AudioDataUtils();
    function decode(decodeFn, audioData) {
      var opts = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
      return new Promise(function(resolve, reject) {
        return decodeFn(audioData, opts).then(function(result) {
          if (AudioDataUtils.isAudioData(result)) {
            if (typeof opts.sampleRate === "number") {
              result = resample(result, opts.sampleRate);
            }
            return resolve(result);
          }
          return reject(new TypeError("Failed to decode audio data"));
        }, reject);
      });
    }
    function resample(audioData, sampleRate) {
      if (audioData.sampleRate === sampleRate) {
        return audioData;
      }
      var rate = audioData.sampleRate / sampleRate;
      var numberOfChannels = audioData.channelData.length;
      var length = Math.round(audioData.channelData[0].length / rate);
      var channelData = nmap(numberOfChannels, function() {
        return new Float32Array(length);
      });
      for (var i = 0; i < length; i++) {
        var ix = i * rate;
        var i0 = ix | 0;
        var i1 = i0 + 1;
        var ia = ix % 1;
        for (var ch = 0; ch < numberOfChannels; ch++) {
          var v0 = audioData.channelData[ch][i0];
          var v1 = audioData.channelData[ch][i1];
          channelData[ch][i] = v0 + ia * (v1 - v0);
        }
      }
      return { numberOfChannels, length, sampleRate, channelData };
    }
    module.exports = { decode, resample };
  }
});

// node_modules/web-audio-engine/lib/decoder.js
var require_decoder = __commonJS({
  "node_modules/web-audio-engine/lib/decoder.js"(exports, module) {
    "use strict";
    var audioType = require_audio_type();
    var WavDecoder = require_wav_decoder();
    var DecoderUtils = require_DecoderUtils();
    var AudioDataUtils = require_AudioDataUtils();
    var AudioBuffer = require_AudioBuffer2();
    var decoders = {};
    function get(type) {
      return decoders[type] || null;
    }
    function set(type, fn) {
      if (typeof fn === "function") {
        decoders[type] = fn;
      }
    }
    function decode(audioData, opts) {
      var type = toAudioType(audioData);
      var decodeFn = decoders[type];
      if (typeof decodeFn !== "function") {
        return Promise.reject(new TypeError("Decoder does not support the audio format: " + (type || "unknown")));
      }
      return DecoderUtils.decode(decodeFn, audioData, opts).then(function(audioData2) {
        return AudioDataUtils.toAudioBuffer(audioData2, AudioBuffer);
      });
    }
    function toAudioType(audioData) {
      if (audioData instanceof ArrayBuffer) {
        audioData = new Uint8Array(audioData, 0, 16);
      }
      return audioType(audioData) || "";
    }
    set("wav", WavDecoder.decode);
    module.exports = { get, set, decode };
  }
});

// node_modules/web-audio-engine/lib/api/BaseAudioContext.js
var require_BaseAudioContext = __commonJS({
  "node_modules/web-audio-engine/lib/api/BaseAudioContext.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var impl = require_impl();
    var EventTarget = require_EventTarget2();
    var AudioDestinationNode = require_AudioDestinationNode2();
    var AudioListener = require_AudioListener2();
    var AudioBuffer = require_AudioBuffer2();
    var AudioBufferSourceNode = require_AudioBufferSourceNode3();
    var ScriptProcessorNode = require_ScriptProcessorNode3();
    var AnalyserNode = require_AnalyserNode3();
    var GainNode = require_GainNode3();
    var DelayNode = require_DelayNode3();
    var BiquadFilterNode = require_BiquadFilterNode3();
    var IIRFilterNode = require_IIRFilterNode3();
    var WaveShaperNode = require_WaveShaperNode3();
    var PannerNode = require_PannerNode3();
    var SpatialPannerNode = require_SpatialPannerNode3();
    var StereoPannerNode = require_StereoPannerNode3();
    var ConvolverNode = require_ConvolverNode3();
    var ConstantSourceNode = require_ConstantSourceNode3();
    var ChannelSplitterNode = require_ChannelSplitterNode3();
    var ChannelMergerNode = require_ChannelMergerNode3();
    var DynamicsCompressorNode = require_DynamicsCompressorNode3();
    var OscillatorNode = require_OscillatorNode3();
    var PeriodicWave = require_PeriodicWave3();
    var decoder = require_decoder();
    var _require = require_utils();
    var defineProp = _require.defineProp;
    var BaseAudioContext = (function(_EventTarget) {
      _inherits(BaseAudioContext2, _EventTarget);
      function BaseAudioContext2(opts) {
        _classCallCheck(this, BaseAudioContext2);
        var _this = _possibleConstructorReturn(this, (BaseAudioContext2.__proto__ || Object.getPrototypeOf(BaseAudioContext2)).call(this));
        defineProp(_this, "_impl", new impl.AudioContext(opts));
        _this._impl.$destination = new AudioDestinationNode(_this, _this._impl.getDestination());
        _this._impl.$listener = new AudioListener(_this, _this._impl.getListener());
        _this._impl.$onstatechange = null;
        return _this;
      }
      _createClass(BaseAudioContext2, [{
        key: "suspend",
        value: function suspend() {
          return this._impl.suspend();
        }
      }, {
        key: "resume",
        value: function resume() {
          return this._impl.resume();
        }
      }, {
        key: "close",
        value: function close() {
          return this._impl.close();
        }
      }, {
        key: "createBuffer",
        value: function createBuffer(numberOfChannels, length, sampleRate) {
          return new AudioBuffer({ numberOfChannels, length, sampleRate });
        }
      }, {
        key: "decodeAudioData",
        value: function decodeAudioData(audioData, successCallback, errorCallback) {
          var promise = decoder.decode(audioData, { sampleRate: this.sampleRate });
          promise.then(successCallback, errorCallback);
          return promise;
        }
      }, {
        key: "createBufferSource",
        value: function createBufferSource() {
          return new AudioBufferSourceNode(this);
        }
      }, {
        key: "createConstantSource",
        value: function createConstantSource() {
          return new ConstantSourceNode(this);
        }
      }, {
        key: "createScriptProcessor",
        value: function createScriptProcessor(bufferSize, numberOfInputChannels, numberOfOutputChannels) {
          return new ScriptProcessorNode(this, { bufferSize, numberOfInputChannels, numberOfOutputChannels });
        }
      }, {
        key: "createAnalyser",
        value: function createAnalyser() {
          return new AnalyserNode(this);
        }
      }, {
        key: "createGain",
        value: function createGain() {
          return new GainNode(this);
        }
      }, {
        key: "createDelay",
        value: function createDelay(maxDelayTime) {
          return new DelayNode(this, { maxDelayTime });
        }
      }, {
        key: "createBiquadFilter",
        value: function createBiquadFilter() {
          return new BiquadFilterNode(this);
        }
      }, {
        key: "createIIRFilter",
        value: function createIIRFilter(feedforward, feedback) {
          return new IIRFilterNode(this, { feedforward, feedback });
        }
      }, {
        key: "createWaveShaper",
        value: function createWaveShaper() {
          return new WaveShaperNode(this);
        }
      }, {
        key: "createPanner",
        value: function createPanner() {
          return new PannerNode(this);
        }
      }, {
        key: "createSpatialPanner",
        value: function createSpatialPanner() {
          return new SpatialPannerNode(this);
        }
      }, {
        key: "createStereoPanner",
        value: function createStereoPanner() {
          return new StereoPannerNode(this);
        }
      }, {
        key: "createConvolver",
        value: function createConvolver() {
          return new ConvolverNode(this);
        }
      }, {
        key: "createChannelSplitter",
        value: function createChannelSplitter(numberOfOutputs) {
          return new ChannelSplitterNode(this, { numberOfOutputs });
        }
      }, {
        key: "createChannelMerger",
        value: function createChannelMerger(numberOfInputs) {
          return new ChannelMergerNode(this, { numberOfInputs });
        }
      }, {
        key: "createDynamicsCompressor",
        value: function createDynamicsCompressor() {
          return new DynamicsCompressorNode(this);
        }
      }, {
        key: "createOscillator",
        value: function createOscillator() {
          return new OscillatorNode(this);
        }
      }, {
        key: "createPeriodicWave",
        value: function createPeriodicWave(real, imag, constraints) {
          return new PeriodicWave(this, { real, imag, constraints });
        }
      }, {
        key: "destination",
        get: function get() {
          return this._impl.$destination;
        }
      }, {
        key: "sampleRate",
        get: function get() {
          return this._impl.getSampleRate();
        }
      }, {
        key: "currentTime",
        get: function get() {
          return this._impl.getCurrentTime();
        }
      }, {
        key: "listener",
        get: function get() {
          return this._impl.$listener;
        }
      }, {
        key: "state",
        get: function get() {
          return this._impl.getState();
        }
      }, {
        key: "onstatechange",
        get: function get() {
          return this._impl.$onstatechange;
        },
        set: function set(callback) {
          this._impl.replaceEventListener("statechange", this._impl.$onstatechange, callback);
          this._impl.$onstatechange = callback;
        }
      }]);
      return BaseAudioContext2;
    })(EventTarget);
    module.exports = BaseAudioContext;
  }
});

// node_modules/web-audio-engine/lib/utils/setImmediate.js
var require_setImmediate = __commonJS({
  "node_modules/web-audio-engine/lib/utils/setImmediate.js"(exports, module) {
    "use strict";
    module.exports = global.setImmediate || function(fn) {
      return setTimeout(fn, 0);
    };
  }
});

// node_modules/web-audio-engine/lib/context/OfflineAudioContext.js
var require_OfflineAudioContext = __commonJS({
  "node_modules/web-audio-engine/lib/context/OfflineAudioContext.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var nmap = require_nmap();
    var AudioDataUtils = require_AudioDataUtils();
    var BaseAudioContext = require_BaseAudioContext();
    var AudioBuffer = require_AudioBuffer2();
    var setImmediate = require_setImmediate();
    var _require = require_utils();
    var defineProp = _require.defineProp;
    var _require2 = require_utils();
    var toValidNumberOfChannels = _require2.toValidNumberOfChannels;
    var toValidSampleRate = _require2.toValidSampleRate;
    var toNumber = _require2.toNumber;
    var _require3 = require_AudioContextState();
    var RUNNING = _require3.RUNNING;
    var SUSPENDED = _require3.SUSPENDED;
    var CLOSED = _require3.CLOSED;
    var OfflineAudioContext3 = (function(_BaseAudioContext) {
      _inherits(OfflineAudioContext4, _BaseAudioContext);
      function OfflineAudioContext4(numberOfChannels, length, sampleRate) {
        _classCallCheck(this, OfflineAudioContext4);
        numberOfChannels = toValidNumberOfChannels(numberOfChannels);
        length = Math.max(0, length | 0);
        sampleRate = toValidSampleRate(sampleRate);
        var _this = _possibleConstructorReturn(this, (OfflineAudioContext4.__proto__ || Object.getPrototypeOf(OfflineAudioContext4)).call(this, { sampleRate, numberOfChannels }));
        _this._impl.$oncomplete = null;
        defineProp(_this, "_numberOfChannels", numberOfChannels);
        defineProp(_this, "_length", length);
        defineProp(_this, "_suspendedTime", Infinity);
        defineProp(_this, "_suspendPromise", null);
        defineProp(_this, "_suspendResolve", null);
        defineProp(_this, "_renderingPromise", null);
        defineProp(_this, "_renderingResolve", null);
        defineProp(_this, "_renderingIterations", 128);
        defineProp(_this, "_audioData", null);
        defineProp(_this, "_writeIndex", 0);
        return _this;
      }
      _createClass(OfflineAudioContext4, [{
        key: "resume",
        /**
         * @return {Promise<void>}
         */
        value: function resume() {
          if (this._impl.state === CLOSED) {
            return Promise.reject(new TypeError("cannot startRendering when an OfflineAudioContext is closed"));
          }
          if (this._renderingPromise === null) {
            return Promise.reject(new TypeError("cannot resume an offline context that has not started"));
          }
          if (this._impl.state === SUSPENDED) {
            render.call(this, this._impl);
          }
          return Promise.resolve();
        }
        /**
         * @param {number} time
         * @return {Promise<void>}
         */
      }, {
        key: "suspend",
        value: function suspend(time) {
          var _this2 = this;
          if (this._impl.state === CLOSED) {
            return Promise.reject(new TypeError("cannot startRendering when an OfflineAudioContext is closed"));
          }
          if (this._suspendPromise !== null) {
            return Promise.reject(new TypeError("cannot schedule more than one suspend"));
          }
          time = Math.max(0, toNumber(time));
          this._suspendedTime = time;
          this._suspendPromise = new Promise(function(resolve) {
            _this2._suspendResolve = resolve;
          });
          return this._suspendPromise;
        }
        /**
         * @return {Promise<void>}
         */
        /* istanbul ignore next */
      }, {
        key: "close",
        value: function close() {
          return Promise.reject(new TypeError("cannot close an OfflineAudioContext"));
        }
        /**
         * @return {Promise<AudioBuffer>}
         */
      }, {
        key: "startRendering",
        value: function startRendering() {
          var _this3 = this;
          if (this._impl.state === CLOSED) {
            return Promise.reject(new TypeError("cannot startRendering when an OfflineAudioContext is closed"));
          }
          if (this._renderingPromise !== null) {
            return Promise.reject(new TypeError("cannot call startRendering more than once"));
          }
          this._renderingPromise = new Promise(function(resolve) {
            var numberOfChannels = _this3._numberOfChannels;
            var length = _this3._length;
            var sampleRate = _this3.sampleRate;
            var blockSize = _this3._impl.blockSize;
            _this3._audioData = createRenderingAudioData(numberOfChannels, length, sampleRate, blockSize);
            _this3._renderingResolve = resolve;
            render.call(_this3, _this3._impl);
          });
          return this._renderingPromise;
        }
      }, {
        key: "length",
        get: function get() {
          return this._length;
        }
        /**
         * @return {function}
         */
      }, {
        key: "oncomplete",
        get: function get() {
          return this._impl.$oncomplete;
        },
        set: function set(callback) {
          this._impl.replaceEventListener("complete", this._impl.$oncomplete, callback);
          this._impl.$oncomplete = callback;
        }
      }]);
      return OfflineAudioContext4;
    })(BaseAudioContext);
    function createRenderingAudioData(numberOfChannels, length, sampleRate, blockSize) {
      length = Math.ceil(length / blockSize) * blockSize;
      var channelData = nmap(numberOfChannels, function() {
        return new Float32Array(length);
      });
      return { numberOfChannels, length, sampleRate, channelData };
    }
    function suspendRendering() {
      this._suspendResolve();
      this._suspendedTime = Infinity;
      this._suspendPromise = this._suspendResolve = null;
      this._impl.changeState(SUSPENDED);
    }
    function doneRendering(audioData) {
      var length = this._length;
      audioData.channelData = audioData.channelData.map(function(channelData) {
        return channelData.subarray(0, length);
      });
      audioData.length = length;
      var audioBuffer = AudioDataUtils.toAudioBuffer(audioData, AudioBuffer);
      this._impl.changeState(CLOSED);
      this._impl.dispatchEvent({ type: "complete", renderedBuffer: audioBuffer });
      this._renderingResolve(audioBuffer);
      this._renderingResolve = null;
    }
    function render(impl) {
      var _this4 = this;
      var audioData = this._audioData;
      var audioDataLength = audioData.length;
      var channelData = audioData.channelData;
      var blockSize = impl.blockSize;
      var renderingIterations = this._renderingIterations;
      var writeIndex = this._writeIndex;
      var loop = function loop2() {
        var remainIterations = (audioDataLength - writeIndex) / blockSize;
        var iterations = Math.min(renderingIterations, remainIterations) | 0;
        for (var i = 0; i < iterations; i++) {
          if (_this4._suspendedTime <= impl.currentTime) {
            _this4._writeIndex = writeIndex;
            return suspendRendering.call(_this4);
          } else {
            impl.process(channelData, writeIndex);
            writeIndex += blockSize;
          }
        }
        _this4._writeIndex = writeIndex;
        if (writeIndex === audioDataLength) {
          doneRendering.call(_this4, audioData);
        } else {
          setImmediate(loop2);
        }
      };
      impl.changeState(RUNNING);
      setImmediate(loop);
    }
    module.exports = OfflineAudioContext3;
  }
});

// node_modules/web-audio-engine/lib/utils/PCMArrayBufferWriter.js
var require_PCMArrayBufferWriter = __commonJS({
  "node_modules/web-audio-engine/lib/utils/PCMArrayBufferWriter.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var PCMArrayBufferWriter = (function() {
      function PCMArrayBufferWriter2(buffer) {
        _classCallCheck(this, PCMArrayBufferWriter2);
        this._view = new DataView(buffer);
        this._pos = 0;
      }
      _createClass(PCMArrayBufferWriter2, [{
        key: "pcm8",
        value: function pcm8(value) {
          value = Math.max(-1, Math.min(value, 1));
          value = (value * 0.5 + 0.5) * 128;
          this._view.setUint8(this._pos, value | 0);
          this._pos += 1;
        }
      }, {
        key: "pcm16",
        value: function pcm16(value) {
          value = Math.max(-1, Math.min(value, 1));
          value = value < 0 ? value * 32768 : value * 32767;
          this._view.setInt16(this._pos, value | 0, true);
          this._pos += 2;
        }
      }, {
        key: "pcm32",
        value: function pcm32(value) {
          value = Math.max(-1, Math.min(value, 1));
          value = value < 0 ? value * 2147483648 : value * 2147483647;
          this._view.setInt32(this._pos, value | 0, true);
          this._pos += 4;
        }
      }, {
        key: "pcm32f",
        value: function pcm32f(value) {
          this._view.setFloat32(this._pos, value, true);
          this._pos += 4;
        }
      }]);
      return PCMArrayBufferWriter2;
    })();
    module.exports = PCMArrayBufferWriter;
  }
});

// node_modules/web-audio-engine/lib/utils/PCMBufferWriter.js
var require_PCMBufferWriter = __commonJS({
  "node_modules/web-audio-engine/lib/utils/PCMBufferWriter.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var PCMBufferWriter = (function() {
      function PCMBufferWriter2(buffer) {
        _classCallCheck(this, PCMBufferWriter2);
        this._buffer = buffer;
        this._pos = 0;
      }
      _createClass(PCMBufferWriter2, [{
        key: "pcm8",
        value: function pcm8(value) {
          value = Math.max(-1, Math.min(value, 1));
          value = (value * 0.5 + 0.5) * 128;
          this._buffer.writeUInt8(value | 0, this._pos);
          this._pos += 1;
        }
      }, {
        key: "pcm16",
        value: function pcm16(value) {
          value = Math.max(-1, Math.min(value, 1));
          value = value < 0 ? value * 32768 : value * 32767;
          this._buffer.writeInt16LE(value | 0, this._pos);
          this._pos += 2;
        }
      }, {
        key: "pcm32",
        value: function pcm32(value) {
          value = Math.max(-1, Math.min(value, 1));
          value = value < 0 ? value * 2147483648 : value * 2147483647;
          this._buffer.writeInt32LE(value | 0, this._pos);
          this._pos += 4;
        }
      }, {
        key: "pcm32f",
        value: function pcm32f(value) {
          this._buffer.writeFloatLE(value, this._pos);
          this._pos += 4;
        }
      }]);
      return PCMBufferWriter2;
    })();
    module.exports = PCMBufferWriter;
  }
});

// node_modules/web-audio-engine/lib/utils/PCMEncoder.js
var require_PCMEncoder = __commonJS({
  "node_modules/web-audio-engine/lib/utils/PCMEncoder.js"(exports, module) {
    "use strict";
    var Buffer2 = global.Buffer;
    var PCMArrayBufferWriter = require_PCMArrayBufferWriter();
    var PCMBufferWriter = require_PCMBufferWriter();
    var PCMWriter = getPCMWriter();
    var alloc = getAllocFunction();
    function create(length, format) {
      var bitDepth = resolveBitDepth(format.bitDepth, format.float);
      var methodName = resolveWriteMethodName(bitDepth, format.float);
      var bytes = bitDepth >> 3;
      var numberOfChannels = format.channels;
      var bufferLength = numberOfChannels * length * bytes;
      if (numberOfChannels === 1) {
        return {
          encode: function encode(channelData) {
            var buffer = alloc(bufferLength);
            var writer = new PCMWriter(buffer);
            var output = channelData[0];
            for (var i = 0, imax = length; i < imax; i++) {
              writer[methodName](output[i]);
            }
            return buffer;
          }
        };
      }
      if (numberOfChannels === 2) {
        return {
          encode: function encode(channelData) {
            var buffer = alloc(bufferLength);
            var writer = new PCMWriter(buffer);
            var outputL = channelData[0];
            var outputR = channelData[1];
            for (var i = 0, imax = length; i < imax; i++) {
              writer[methodName](outputL[i]);
              writer[methodName](outputR[i]);
            }
            return buffer;
          }
        };
      }
      return {
        encode: function encode(channelData) {
          var buffer = alloc(bufferLength);
          var writer = new PCMWriter(buffer);
          for (var i = 0, imax = length; i < imax; i++) {
            for (var ch = 0; ch < numberOfChannels; ch++) {
              writer[methodName](channelData[ch][i]);
            }
          }
          return buffer;
        }
      };
    }
    function resolveBitDepth(bitDepth, float) {
      return float ? 32 : bitDepth;
    }
    function resolveWriteMethodName(bitDepth, float) {
      if (float) {
        return "pcm32f";
      }
      return "pcm" + bitDepth;
    }
    function getPCMWriter() {
      return Buffer2 ? PCMBufferWriter : PCMArrayBufferWriter;
    }
    function getAllocFunction() {
      return Buffer2 ? Buffer2.alloc ? Buffer2.alloc : newBuffer : newArrayBuffer;
    }
    function newBuffer(size) {
      return new Buffer2(size);
    }
    function newArrayBuffer(size) {
      return new Uint8Array(size).buffer;
    }
    module.exports = { create };
  }
});

// node_modules/web-audio-engine/lib/context/StreamAudioContext.js
var require_StreamAudioContext = __commonJS({
  "node_modules/web-audio-engine/lib/context/StreamAudioContext.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    var _get = function get(object, property, receiver) {
      if (object === null) object = Function.prototype;
      var desc = Object.getOwnPropertyDescriptor(object, property);
      if (desc === void 0) {
        var parent = Object.getPrototypeOf(object);
        if (parent === null) {
          return void 0;
        } else {
          return get(parent, property, receiver);
        }
      } else if ("value" in desc) {
        return desc.value;
      } else {
        var getter = desc.get;
        if (getter === void 0) {
          return void 0;
        }
        return getter.call(receiver);
      }
    };
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var nmap = require_nmap();
    var config = require_config();
    var BaseAudioContext = require_BaseAudioContext();
    var PCMEncoder = require_PCMEncoder();
    var setImmediate = require_setImmediate();
    var _require = require_utils();
    var defaults = _require.defaults;
    var defineProp = _require.defineProp;
    var _require2 = require_utils();
    var toValidSampleRate = _require2.toValidSampleRate;
    var toValidBlockSize = _require2.toValidBlockSize;
    var toValidNumberOfChannels = _require2.toValidNumberOfChannels;
    var toValidBitDepth = _require2.toValidBitDepth;
    var _require3 = require_AudioContextState();
    var RUNNING = _require3.RUNNING;
    var SUSPENDED = _require3.SUSPENDED;
    var CLOSED = _require3.CLOSED;
    var noopWriter = { write: function write() {
      return true;
    } };
    var StreamAudioContext = (function(_BaseAudioContext) {
      _inherits(StreamAudioContext2, _BaseAudioContext);
      function StreamAudioContext2() {
        var opts = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
        _classCallCheck(this, StreamAudioContext2);
        var sampleRate = defaults(opts.sampleRate, config.sampleRate);
        var blockSize = defaults(opts.blockSize, config.blockSize);
        var numberOfChannels = defaults(opts.channels || opts.numberOfChannels, config.numberOfChannels);
        var bitDepth = defaults(opts.bitDepth, config.bitDepth);
        var floatingPoint = opts.float || opts.floatingPoint;
        sampleRate = toValidSampleRate(sampleRate);
        blockSize = toValidBlockSize(blockSize);
        numberOfChannels = toValidNumberOfChannels(numberOfChannels);
        bitDepth = toValidBitDepth(bitDepth);
        floatingPoint = !!floatingPoint;
        var _this = _possibleConstructorReturn(this, (StreamAudioContext2.__proto__ || Object.getPrototypeOf(StreamAudioContext2)).call(this, { sampleRate, blockSize, numberOfChannels }));
        var format = { sampleRate, channels: numberOfChannels, bitDepth, float: floatingPoint };
        var encoder = PCMEncoder.create(blockSize, format);
        defineProp(_this, "_numberOfChannels", numberOfChannels);
        defineProp(_this, "_encoder", encoder);
        defineProp(_this, "_blockSize", blockSize);
        defineProp(_this, "_stream", noopWriter);
        defineProp(_this, "_isPlaying", false);
        defineProp(_this, "_format", format);
        return _this;
      }
      _createClass(StreamAudioContext2, [{
        key: "pipe",
        /**
         * @param {Writable}
         * @return {Writable}
         */
        value: function pipe(stream) {
          this._stream = stream;
          return stream;
        }
        /**
         * @return {Promise<void>}
         */
      }, {
        key: "resume",
        value: function resume() {
          if (this.state === SUSPENDED) {
            this._resume();
          }
          return _get(StreamAudioContext2.prototype.__proto__ || Object.getPrototypeOf(StreamAudioContext2.prototype), "resume", this).call(this);
        }
        /**
         * @return {Promise<void>}
         */
      }, {
        key: "suspend",
        value: function suspend() {
          if (this.state === RUNNING) {
            this._suspend();
          }
          return _get(StreamAudioContext2.prototype.__proto__ || Object.getPrototypeOf(StreamAudioContext2.prototype), "suspend", this).call(this);
        }
        /**
         * @return {Promise<void>}
         */
      }, {
        key: "close",
        value: function close() {
          if (this.state !== CLOSED) {
            this._close();
          }
          return _get(StreamAudioContext2.prototype.__proto__ || Object.getPrototypeOf(StreamAudioContext2.prototype), "close", this).call(this);
        }
      }, {
        key: "_resume",
        value: function _resume() {
          var _this2 = this;
          var contextStartTime = this.currentTime;
          var timerStartTime = Date.now();
          var encoder = this._encoder;
          var impl = this._impl;
          var aheadTime = 0.1;
          var channelData = nmap(this._numberOfChannels, function() {
            return new Float32Array(_this2._blockSize);
          });
          var renderingProcess = function renderingProcess2() {
            if (_this2._isPlaying) {
              var contextElapsed = impl.currentTime - contextStartTime;
              var timerElapsed = (Date.now() - timerStartTime) / 1e3;
              if (contextElapsed < timerElapsed + aheadTime) {
                impl.process(channelData, 0);
                var buffer = encoder.encode(channelData);
                if (!_this2._stream.write(buffer)) {
                  _this2._stream.once("drain", renderingProcess2);
                  return;
                }
              }
              setTimeout(renderingProcess2, 0);
            }
          };
          this._isPlaying = true;
          setImmediate(renderingProcess);
        }
      }, {
        key: "_suspend",
        value: function _suspend() {
          this._isPlaying = false;
        }
      }, {
        key: "_close",
        value: function _close() {
          this._suspend();
          if (this._stream !== null) {
            this._stream = null;
          }
        }
      }, {
        key: "numberOfChannels",
        get: function get() {
          return this._impl.numberOfChannels;
        }
        /**
         * @return {number}
         */
      }, {
        key: "blockSize",
        get: function get() {
          return this._impl.blockSize;
        }
        /**
         * @return {object}
         */
      }, {
        key: "format",
        get: function get() {
          return this._format;
        }
      }]);
      return StreamAudioContext2;
    })(BaseAudioContext);
    module.exports = StreamAudioContext;
  }
});

// node_modules/wav-encoder/index.js
var require_wav_encoder = __commonJS({
  "node_modules/wav-encoder/index.js"(exports, module) {
    "use strict";
    function encodeSync(audioData, opts) {
      opts = opts || {};
      audioData = toAudioData(audioData);
      if (audioData === null) {
        throw new TypeError("Invalid AudioData");
      }
      var floatingPoint = !!(opts.floatingPoint || opts.float);
      var bitDepth = floatingPoint ? 32 : opts.bitDepth | 0 || 16;
      var bytes = bitDepth >> 3;
      var length = audioData.length * audioData.numberOfChannels * bytes;
      var dataView = new DataView(new Uint8Array(44 + length).buffer);
      var writer = createWriter(dataView);
      var format = {
        formatId: floatingPoint ? 3 : 1,
        floatingPoint,
        numberOfChannels: audioData.numberOfChannels,
        sampleRate: audioData.sampleRate,
        bitDepth
      };
      writeHeader(writer, format, dataView.buffer.byteLength - 8);
      var err = writeData(writer, format, length, audioData, opts);
      if (err instanceof Error) {
        throw err;
      }
      return dataView.buffer;
    }
    function encode(audioData, opts) {
      return new Promise(function(resolve) {
        resolve(encodeSync(audioData, opts));
      });
    }
    function toAudioData(data) {
      var audioData = {};
      if (typeof data.sampleRate !== "number") {
        return null;
      }
      if (!Array.isArray(data.channelData)) {
        return null;
      }
      if (!(data.channelData[0] instanceof Float32Array)) {
        return null;
      }
      audioData.numberOfChannels = data.channelData.length;
      audioData.length = data.channelData[0].length | 0;
      audioData.sampleRate = data.sampleRate | 0;
      audioData.channelData = data.channelData;
      return audioData;
    }
    function writeHeader(writer, format, length) {
      var bytes = format.bitDepth >> 3;
      writer.string("RIFF");
      writer.uint32(length);
      writer.string("WAVE");
      writer.string("fmt ");
      writer.uint32(16);
      writer.uint16(format.floatingPoint ? 3 : 1);
      writer.uint16(format.numberOfChannels);
      writer.uint32(format.sampleRate);
      writer.uint32(format.sampleRate * format.numberOfChannels * bytes);
      writer.uint16(format.numberOfChannels * bytes);
      writer.uint16(format.bitDepth);
    }
    function writeData(writer, format, length, audioData, opts) {
      var bitDepth = format.bitDepth;
      var encoderOption = format.floatingPoint ? "f" : opts.symmetric ? "s" : "";
      var methodName = "pcm" + bitDepth + encoderOption;
      if (!writer[methodName]) {
        return new TypeError("Not supported bit depth: " + bitDepth);
      }
      var write = writer[methodName].bind(writer);
      var numberOfChannels = format.numberOfChannels;
      var channelData = audioData.channelData;
      writer.string("data");
      writer.uint32(length);
      for (var i = 0, imax = audioData.length; i < imax; i++) {
        for (var ch = 0; ch < numberOfChannels; ch++) {
          write(channelData[ch][i]);
        }
      }
    }
    function createWriter(dataView) {
      var pos = 0;
      return {
        int16: function(value) {
          dataView.setInt16(pos, value, true);
          pos += 2;
        },
        uint16: function(value) {
          dataView.setUint16(pos, value, true);
          pos += 2;
        },
        uint32: function(value) {
          dataView.setUint32(pos, value, true);
          pos += 4;
        },
        string: function(value) {
          for (var i = 0, imax = value.length; i < imax; i++) {
            dataView.setUint8(pos++, value.charCodeAt(i));
          }
        },
        pcm8: function(value) {
          value = Math.max(-1, Math.min(value, 1));
          value = (value * 0.5 + 0.5) * 255;
          value = Math.round(value) | 0;
          dataView.setUint8(pos, value, true);
          pos += 1;
        },
        pcm8s: function(value) {
          value = Math.round(value * 128) + 128;
          value = Math.max(0, Math.min(value, 255));
          dataView.setUint8(pos, value, true);
          pos += 1;
        },
        pcm16: function(value) {
          value = Math.max(-1, Math.min(value, 1));
          value = value < 0 ? value * 32768 : value * 32767;
          value = Math.round(value) | 0;
          dataView.setInt16(pos, value, true);
          pos += 2;
        },
        pcm16s: function(value) {
          value = Math.round(value * 32768);
          value = Math.max(-32768, Math.min(value, 32767));
          dataView.setInt16(pos, value, true);
          pos += 2;
        },
        pcm24: function(value) {
          value = Math.max(-1, Math.min(value, 1));
          value = value < 0 ? 16777216 + value * 8388608 : value * 8388607;
          value = Math.round(value) | 0;
          var x0 = value >> 0 & 255;
          var x1 = value >> 8 & 255;
          var x2 = value >> 16 & 255;
          dataView.setUint8(pos + 0, x0);
          dataView.setUint8(pos + 1, x1);
          dataView.setUint8(pos + 2, x2);
          pos += 3;
        },
        pcm24s: function(value) {
          value = Math.round(value * 8388608);
          value = Math.max(-8388608, Math.min(value, 8388607));
          var x0 = value >> 0 & 255;
          var x1 = value >> 8 & 255;
          var x2 = value >> 16 & 255;
          dataView.setUint8(pos + 0, x0);
          dataView.setUint8(pos + 1, x1);
          dataView.setUint8(pos + 2, x2);
          pos += 3;
        },
        pcm32: function(value) {
          value = Math.max(-1, Math.min(value, 1));
          value = value < 0 ? value * 2147483648 : value * 2147483647;
          value = Math.round(value) | 0;
          dataView.setInt32(pos, value, true);
          pos += 4;
        },
        pcm32s: function(value) {
          value = Math.round(value * 2147483648);
          value = Math.max(-2147483648, Math.min(value, 2147483647));
          dataView.setInt32(pos, value, true);
          pos += 4;
        },
        pcm32f: function(value) {
          dataView.setFloat32(pos, value, true);
          pos += 4;
        }
      };
    }
    module.exports.encode = encode;
    module.exports.encode.sync = encodeSync;
  }
});

// node_modules/web-audio-engine/lib/utils/EncoderUtils.js
var require_EncoderUtils = __commonJS({
  "node_modules/web-audio-engine/lib/utils/EncoderUtils.js"(exports, module) {
    "use strict";
    var AudioDataUtils = require_AudioDataUtils();
    function encode(encodeFn, audioData) {
      var opts = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
      if (!AudioDataUtils.isAudioData(audioData)) {
        audioData = AudioDataUtils.toAudioData(audioData);
      }
      return encodeFn(audioData, opts);
    }
    module.exports = { encode };
  }
});

// node_modules/web-audio-engine/lib/encoder.js
var require_encoder = __commonJS({
  "node_modules/web-audio-engine/lib/encoder.js"(exports, module) {
    "use strict";
    var WavEncoder = require_wav_encoder();
    var EncoderUtils = require_EncoderUtils();
    var encoders = {};
    function get(type) {
      return encoders[type] || null;
    }
    function set(type, fn) {
      if (typeof fn === "function") {
        encoders[type] = fn;
      }
    }
    function encode(audioData) {
      var opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
      var type = opts.type || "wav";
      var encodeFn = encoders[type];
      if (typeof encodeFn !== "function") {
        return Promise.reject(new TypeError("Encoder does not support the audio format: " + type));
      }
      return EncoderUtils.encode(encodeFn, audioData, opts);
    }
    set("wav", WavEncoder.encode);
    module.exports = { get, set, encode };
  }
});

// node_modules/web-audio-engine/lib/context/RenderingAudioContext.js
var require_RenderingAudioContext = __commonJS({
  "node_modules/web-audio-engine/lib/context/RenderingAudioContext.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var nmap = require_nmap();
    var config = require_config();
    var BaseAudioContext = require_BaseAudioContext();
    var encoder = require_encoder();
    var _require = require_utils();
    var defaults = _require.defaults;
    var defineProp = _require.defineProp;
    var _require2 = require_utils();
    var toValidSampleRate = _require2.toValidSampleRate;
    var toValidBlockSize = _require2.toValidBlockSize;
    var toValidNumberOfChannels = _require2.toValidNumberOfChannels;
    var toValidBitDepth = _require2.toValidBitDepth;
    var toAudioTime = _require2.toAudioTime;
    var _require3 = require_AudioContextState();
    var RUNNING = _require3.RUNNING;
    var SUSPENDED = _require3.SUSPENDED;
    var RenderingAudioContext = (function(_BaseAudioContext) {
      _inherits(RenderingAudioContext2, _BaseAudioContext);
      function RenderingAudioContext2() {
        var opts = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
        _classCallCheck(this, RenderingAudioContext2);
        var sampleRate = defaults(opts.sampleRate, config.sampleRate);
        var blockSize = defaults(opts.blockSize, config.blockSize);
        var numberOfChannels = defaults(opts.channels || opts.numberOfChannels, config.numberOfChannels);
        var bitDepth = defaults(opts.bitDepth, config.bitDepth);
        var floatingPoint = opts.float || opts.floatingPoint;
        sampleRate = toValidSampleRate(sampleRate);
        blockSize = toValidBlockSize(blockSize);
        numberOfChannels = toValidNumberOfChannels(numberOfChannels);
        bitDepth = toValidBitDepth(bitDepth);
        floatingPoint = !!floatingPoint;
        var _this = _possibleConstructorReturn(this, (RenderingAudioContext2.__proto__ || Object.getPrototypeOf(RenderingAudioContext2)).call(this, { sampleRate, blockSize, numberOfChannels }));
        defineProp(_this, "_format", { sampleRate, channels: numberOfChannels, bitDepth, float: floatingPoint });
        defineProp(_this, "_rendered", []);
        return _this;
      }
      _createClass(RenderingAudioContext2, [{
        key: "processTo",
        /**
         * @param {number|string} time
         */
        value: function processTo(time) {
          time = toAudioTime(time);
          var duration = time - this.currentTime;
          if (duration <= 0) {
            return;
          }
          var impl = this._impl;
          var blockSize = impl.blockSize;
          var iterations = Math.ceil(duration * this.sampleRate / blockSize);
          var bufferLength = blockSize * iterations;
          var numberOfChannels = this._format.channels;
          var buffers = nmap(numberOfChannels, function() {
            return new Float32Array(bufferLength);
          });
          impl.changeState(RUNNING);
          for (var i = 0; i < iterations; i++) {
            impl.process(buffers, i * blockSize);
          }
          this._rendered.push(buffers);
          impl.changeState(SUSPENDED);
        }
        /**
         * @return {AudioData}
         */
      }, {
        key: "exportAsAudioData",
        value: function exportAsAudioData() {
          var numberOfChannels = this._format.channels;
          var length = this._rendered.reduce(function(length2, buffers) {
            return length2 + buffers[0].length;
          }, 0);
          var sampleRate = this._format.sampleRate;
          var channelData = nmap(numberOfChannels, function() {
            return new Float32Array(length);
          });
          var audioData = { numberOfChannels, length, sampleRate, channelData };
          var offset = 0;
          this._rendered.forEach(function(buffers) {
            for (var ch = 0; ch < numberOfChannels; ch++) {
              channelData[ch].set(buffers[ch], offset);
            }
            offset += buffers[0].length;
          });
          return audioData;
        }
        /**
         * @param {AudioData} audioData
         * @param {object}    opts
         */
      }, {
        key: "encodeAudioData",
        value: function encodeAudioData(audioData, opts) {
          opts = Object.assign({}, this._format, opts);
          return encoder.encode(audioData, opts);
        }
      }, {
        key: "numberOfChannels",
        get: function get() {
          return this._impl.numberOfChannels;
        }
        /**
         * @return {number}
         */
      }, {
        key: "blockSize",
        get: function get() {
          return this._impl.blockSize;
        }
        /**
         * @return {object}
         */
      }, {
        key: "format",
        get: function get() {
          return this._format;
        }
      }]);
      return RenderingAudioContext2;
    })(BaseAudioContext);
    module.exports = RenderingAudioContext;
  }
});

// node_modules/web-audio-engine/lib/context/WebAudioContext.js
var require_WebAudioContext = __commonJS({
  "node_modules/web-audio-engine/lib/context/WebAudioContext.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    var _get = function get(object, property, receiver) {
      if (object === null) object = Function.prototype;
      var desc = Object.getOwnPropertyDescriptor(object, property);
      if (desc === void 0) {
        var parent = Object.getPrototypeOf(object);
        if (parent === null) {
          return void 0;
        } else {
          return get(parent, property, receiver);
        }
      } else if ("value" in desc) {
        return desc.value;
      } else {
        var getter = desc.get;
        if (getter === void 0) {
          return void 0;
        }
        return getter.call(receiver);
      }
    };
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    function _possibleConstructorReturn(self, call) {
      if (!self) {
        throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
      }
      return call && (typeof call === "object" || typeof call === "function") ? call : self;
    }
    function _inherits(subClass, superClass) {
      if (typeof superClass !== "function" && superClass !== null) {
        throw new TypeError("Super expression must either be null or a function, not " + typeof superClass);
      }
      subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } });
      if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass;
    }
    var config = require_config();
    var BaseAudioContext = require_BaseAudioContext();
    var _require = require_utils();
    var defaults = _require.defaults;
    var defineProp = _require.defineProp;
    var _require2 = require_utils();
    var toValidBlockSize = _require2.toValidBlockSize;
    var toValidNumberOfChannels = _require2.toValidNumberOfChannels;
    var toPowerOfTwo = _require2.toPowerOfTwo;
    var DSPAlgorithm = [];
    var WebAudioContext = (function(_BaseAudioContext) {
      _inherits(WebAudioContext2, _BaseAudioContext);
      function WebAudioContext2() {
        var opts = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
        _classCallCheck(this, WebAudioContext2);
        var destination = opts.destination || opts.context.destination;
        var context = destination.context;
        var sampleRate = context.sampleRate;
        var blockSize = defaults(opts.blockSize, config.blockSize);
        var numberOfChannels = defaults(opts.numberOfChannels, config.numberOfChannels);
        var bufferSize = defaults(opts.bufferSize, 1024);
        blockSize = toValidBlockSize(blockSize);
        numberOfChannels = toValidNumberOfChannels(numberOfChannels);
        bufferSize = toPowerOfTwo(bufferSize);
        bufferSize = Math.max(256, Math.min(bufferSize, 16384));
        var _this = _possibleConstructorReturn(this, (WebAudioContext2.__proto__ || Object.getPrototypeOf(WebAudioContext2)).call(this, { sampleRate, blockSize, numberOfChannels }));
        var processor = context.createScriptProcessor(bufferSize, 0, numberOfChannels);
        var dspProcess = DSPAlgorithm[numberOfChannels] || DSPAlgorithm[0];
        processor.onaudioprocess = dspProcess(_this._impl, numberOfChannels, bufferSize);
        defineProp(_this, "_originalContext", context);
        defineProp(_this, "_destination", destination);
        defineProp(_this, "_processor", processor);
        return _this;
      }
      _createClass(WebAudioContext2, [{
        key: "resume",
        /**
         * @return {Promise<void>}
         */
        value: function resume() {
          if (this._processor) {
            this._processor.connect(this._destination);
          }
          return _get(WebAudioContext2.prototype.__proto__ || Object.getPrototypeOf(WebAudioContext2.prototype), "resume", this).call(this);
        }
        /**
         * @return {Promise<void>}
         */
      }, {
        key: "suspend",
        value: function suspend() {
          if (this._processor) {
            this._processor.disconnect();
          }
          return _get(WebAudioContext2.prototype.__proto__ || Object.getPrototypeOf(WebAudioContext2.prototype), "suspend", this).call(this);
        }
        /**
         * @return {Promise<void>}
         */
      }, {
        key: "close",
        value: function close() {
          if (this._processor) {
            this._processor.disconnect();
            this._processor = null;
          }
          return _get(WebAudioContext2.prototype.__proto__ || Object.getPrototypeOf(WebAudioContext2.prototype), "close", this).call(this);
        }
      }, {
        key: "originalContext",
        get: function get() {
          return this._originalContext;
        }
      }]);
      return WebAudioContext2;
    })(BaseAudioContext);
    DSPAlgorithm[0] = function(impl, numberOfChannels, bufferSize) {
      var blockSize = impl.blockSize;
      var iterations = bufferSize / blockSize;
      var channelData = new Array(numberOfChannels);
      return function(e) {
        var outputBuffer = e.outputBuffer;
        for (var ch = 0; ch < numberOfChannels; ch++) {
          channelData[ch] = outputBuffer.getChannelData(ch);
        }
        for (var i = 0; i < iterations; i++) {
          impl.process(channelData, i * blockSize);
        }
      };
    };
    DSPAlgorithm[1] = function(impl, numberOfChannels, bufferSize) {
      var blockSize = impl.blockSize;
      var iterations = bufferSize / blockSize;
      return function(e) {
        var channelData = [e.outputBuffer.getChannelData(0)];
        for (var i = 0; i < iterations; i++) {
          impl.process(channelData, i * blockSize);
        }
      };
    };
    DSPAlgorithm[2] = function(impl, numberOfChannels, bufferSize) {
      var blockSize = impl.blockSize;
      var iterations = bufferSize / blockSize;
      return function(e) {
        var outputBuffer = e.outputBuffer;
        var channelData = [outputBuffer.getChannelData(0), outputBuffer.getChannelData(1)];
        for (var i = 0; i < iterations; i++) {
          impl.process(channelData, i * blockSize);
        }
      };
    };
    module.exports = WebAudioContext;
  }
});

// node_modules/web-audio-engine/lib/api/SpatialListener.js
var require_SpatialListener = __commonJS({
  "node_modules/web-audio-engine/lib/api/SpatialListener.js"(exports, module) {
    "use strict";
    var _createClass = /* @__PURE__ */ (function() {
      function defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, descriptor.key, descriptor);
        }
      }
      return function(Constructor, protoProps, staticProps) {
        if (protoProps) defineProperties(Constructor.prototype, protoProps);
        if (staticProps) defineProperties(Constructor, staticProps);
        return Constructor;
      };
    })();
    function _classCallCheck(instance, Constructor) {
      if (!(instance instanceof Constructor)) {
        throw new TypeError("Cannot call a class as a function");
      }
    }
    var AudioParam = require_AudioParam3();
    var _require = require_utils();
    var defineProp = _require.defineProp;
    var SpatialListener = (function() {
      function SpatialListener2(context, impl) {
        _classCallCheck(this, SpatialListener2);
        defineProp(this, "_context", context);
        defineProp(this, "_impl", impl);
        this._impl.$positionX = new AudioParam(context, this._impl.getPositionX());
        this._impl.$positionY = new AudioParam(context, this._impl.getPositionY());
        this._impl.$positionZ = new AudioParam(context, this._impl.getPositionZ());
        this._impl.$forwardX = new AudioParam(context, this._impl.getForwardX());
        this._impl.$forwardY = new AudioParam(context, this._impl.getForwardY());
        this._impl.$forwardZ = new AudioParam(context, this._impl.getForwardZ());
        this._impl.$upX = new AudioParam(context, this._impl.getUpX());
        this._impl.$upY = new AudioParam(context, this._impl.getUpY());
        this._impl.$upZ = new AudioParam(context, this._impl.getUpZ());
      }
      _createClass(SpatialListener2, [{
        key: "positionX",
        get: function get() {
          return this._impl.$positionX;
        }
      }, {
        key: "positionY",
        get: function get() {
          return this._impl.$positionY;
        }
      }, {
        key: "positionZ",
        get: function get() {
          return this._impl.$positionZ;
        }
      }, {
        key: "forwardX",
        get: function get() {
          return this._impl.$forwardX;
        }
      }, {
        key: "forwardY",
        get: function get() {
          return this._impl.$forwardY;
        }
      }, {
        key: "forwardZ",
        get: function get() {
          return this._impl.$forwardZ;
        }
      }, {
        key: "upX",
        get: function get() {
          return this._impl.$upX;
        }
      }, {
        key: "upY",
        get: function get() {
          return this._impl.$upY;
        }
      }, {
        key: "upZ",
        get: function get() {
          return this._impl.$upZ;
        }
      }]);
      return SpatialListener2;
    })();
    module.exports = SpatialListener;
  }
});

// node_modules/web-audio-engine/lib/api/index.js
var require_api = __commonJS({
  "node_modules/web-audio-engine/lib/api/index.js"(exports, module) {
    "use strict";
    module.exports = {
      AnalyserNode: require_AnalyserNode3(),
      AudioBuffer: require_AudioBuffer2(),
      AudioBufferSourceNode: require_AudioBufferSourceNode3(),
      AudioDestinationNode: require_AudioDestinationNode2(),
      AudioListener: require_AudioListener2(),
      AudioNode: require_AudioNode2(),
      AudioParam: require_AudioParam3(),
      AudioScheduledSourceNode: require_AudioScheduledSourceNode2(),
      BaseAudioContext: require_BaseAudioContext(),
      BiquadFilterNode: require_BiquadFilterNode3(),
      ChannelMergerNode: require_ChannelMergerNode3(),
      ChannelSplitterNode: require_ChannelSplitterNode3(),
      ConstantSourceNode: require_ConstantSourceNode3(),
      ConvolverNode: require_ConvolverNode3(),
      DelayNode: require_DelayNode3(),
      DynamicsCompressorNode: require_DynamicsCompressorNode3(),
      EventTarget: require_EventTarget2(),
      GainNode: require_GainNode3(),
      IIRFilterNode: require_IIRFilterNode3(),
      OscillatorNode: require_OscillatorNode3(),
      PannerNode: require_PannerNode3(),
      PeriodicWave: require_PeriodicWave3(),
      ScriptProcessorNode: require_ScriptProcessorNode3(),
      SpatialListener: require_SpatialListener(),
      SpatialPannerNode: require_SpatialPannerNode3(),
      StereoPannerNode: require_StereoPannerNode3(),
      WaveShaperNode: require_WaveShaperNode3()
    };
  }
});

// node_modules/web-audio-engine/lib/index.js
var require_lib3 = __commonJS({
  "node_modules/web-audio-engine/lib/index.js"(exports, module) {
    "use strict";
    var OfflineAudioContext3 = require_OfflineAudioContext();
    var StreamAudioContext = require_StreamAudioContext();
    var RenderingAudioContext = require_RenderingAudioContext();
    var WebAudioContext = require_WebAudioContext();
    var api = require_api();
    var impl = require_impl();
    var decoder = require_decoder();
    var encoder = require_encoder();
    module.exports = {
      OfflineAudioContext: OfflineAudioContext3,
      StreamAudioContext,
      RenderingAudioContext,
      WebAudioContext,
      api,
      impl,
      decoder,
      encoder
    };
  }
});

// src/mix.ts
var import_web_audio_engine = __toESM(require_lib3(), 1);
import fs from "node:fs";

// src/voice-meta.json
var voice_meta_default = {
  v1: {
    dur: 6.368,
    tone: "sad"
  },
  v2a: {
    dur: 7.584,
    tone: "sad"
  },
  v2b: {
    dur: 3.904,
    tone: "sad"
  },
  v3a: {
    dur: 7.12,
    tone: "savage"
  },
  v3b: {
    dur: 1.328,
    tone: "savage"
  },
  v4a: {
    dur: 0.832,
    tone: "savage"
  },
  v4b: {
    dur: 0.944,
    tone: "savage"
  },
  v4c: {
    dur: 3.136,
    tone: "savage"
  }
};

// src/ep/plan.ts
var D = (k) => voice_meta_default[k].dur;
var T = {
  V1: 0.6,
  V2A: 7.5,
  V2B: 15.6,
  LIGHTNING: 19,
  TWIST: 20.5,
  SHADES: 21,
  PHONK: 21.25,
  V3A: 21.7,
  BEEP1: 28.9,
  V3B: 29.5,
  V4A: 31.95,
  BEEP2: 32.8,
  V4B: 33.35,
  V4C: 34.65,
  RUN: 37.95,
  SLAM: 39.3,
  END: 42,
  BEEP_LEN: 0.5,
  BPM: 140
};
var CLIPS = [
  { key: "v1", start: T.V1, dur: D("v1"), tone: "sad", text: "\u09A6\u09C7\u0996\u09A4\u09C7 \u09A6\u09C7\u0996\u09A4\u09C7 \u09A6\u09C1\u0987 \u09B9\u09BE\u099C\u09BE\u09B0 \u099B\u09BE\u09AC\u09CD\u09AC\u09BF\u09B6 \u09B8\u09BE\u09B2\u099F\u09BE\u0993 \u09B6\u09C7\u09B7\u09C7\u09B0 \u09AA\u09A5\u09C7 ... \u09AC\u099B\u09B0\u099F\u09BE \u09B9\u09AF\u09BC\u09A4\u09CB \u0985\u09A8\u09C7\u0995\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF\u0987 \u0996\u09C1\u09AC \u0995\u09A0\u09BF\u09A8 \u099B\u09BF\u09B2 ...", sub: "\u09A6\u09C7\u0996\u09A4\u09C7 \u09A6\u09C7\u0996\u09A4\u09C7 **\u09E8\u09E6\u09E8\u09EC** \u09B8\u09BE\u09B2\u099F\u09BE\u0993 \u09B6\u09C7\u09B7\u09C7\u09B0 \u09AA\u09A5\u09C7...\n\u09AC\u099B\u09B0\u099F\u09BE \u09B9\u09AF\u09BC\u09A4\u09CB \u0985\u09A8\u09C7\u0995\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF\u0987 **\u0996\u09C1\u09AC \u0995\u09A0\u09BF\u09A8** \u099B\u09BF\u09B2..." },
  { key: "v2a", start: T.V2A, dur: D("v2a"), tone: "sad", text: "\u098F\u0987 \u09AA\u09C1\u09B0\u09CB \u098F\u0995\u099F\u09BE \u09AC\u099B\u09B0\u09C7 ... \u0986\u09AE\u09BE\u09B0 \u0995\u09CB\u09A8\u09CB \u0986\u099A\u09B0\u09A3\u09C7 \u0995\u09CB\u09A8\u09CB \u0995\u09A5\u09BE\u09AF\u09BC \u09AF\u09A6\u09BF \u0986\u09AE\u09BF \u0986\u09AA\u09A8\u09BE\u0995\u09C7 \u09AC\u09BF\u09A8\u09CD\u09A6\u09C1\u09AE\u09BE\u09A4\u09CD\u09B0 \u0995\u09B7\u09CD\u099F \u09A6\u09BF\u09AF\u09BC\u09C7 \u09A5\u09BE\u0995\u09BF \u0995\u09BE\u09B0\u09CB \u09AE\u09A8 \u09AD\u09C7\u0999\u09C7 \u09A5\u09BE\u0995\u09BF ...", sub: "\u098F\u0987 \u09AA\u09C1\u09B0\u09CB \u098F\u0995\u099F\u09BE \u09AC\u099B\u09B0\u09C7... \u0986\u09AE\u09BE\u09B0 \u0995\u09CB\u09A8\u09CB \u0986\u099A\u09B0\u09A3\u09C7, \u0995\u09CB\u09A8\u09CB \u0995\u09A5\u09BE\u09AF\u09BC\n\u09AF\u09A6\u09BF \u0986\u09AA\u09A8\u09BE\u0995\u09C7 **\u0995\u09B7\u09CD\u099F** \u09A6\u09BF\u09AF\u09BC\u09C7 \u09A5\u09BE\u0995\u09BF, \u0995\u09BE\u09B0\u09CB **\u09AE\u09A8 \u09AD\u09C7\u0999\u09C7** \u09A5\u09BE\u0995\u09BF..." },
  { key: "v2b", start: T.V2B, dur: D("v2b"), tone: "sad", text: "\u09A4\u09AC\u09C7 \u09AC\u099B\u09B0 \u09B6\u09C7\u09B7\u09C7 \u09AE\u09A8 \u09A5\u09C7\u0995\u09C7 \u0986\u09AA\u09A8\u09BE\u09A6\u09C7\u09B0 \u098F\u0995\u099F\u09BE \u0995\u09A5\u09BE\u0987 \u09AC\u09B2\u09A4\u09C7 \u099A\u09BE\u0987 ...", sub: "\u09A4\u09AC\u09C7 \u09AC\u099B\u09B0 \u09B6\u09C7\u09B7\u09C7, \u09AE\u09A8 \u09A5\u09C7\u0995\u09C7 \u0986\u09AA\u09A8\u09BE\u09A6\u09C7\u09B0\n**\u098F\u0995\u099F\u09BE \u0995\u09A5\u09BE\u0987** \u09AC\u09B2\u09A4\u09C7 \u099A\u09BE\u0987..." },
  { key: "v3a", start: T.V3A, dur: D("v3a"), tone: "savage", text: "\u098F\u0995\u099F\u09BE \u0995\u09BE\u0997\u099C \u09A8\u09C7\u09A8 \u09B8\u09C7\u0996\u09BE\u09A8\u09C7 \u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09B7\u09CD\u099F\u09C7\u09B0 \u0995\u09A5\u09BE \u09B8\u09C1\u09A8\u09CD\u09A6\u09B0 \u0995\u09B0\u09C7 \u09B2\u09BF\u0996\u09C1\u09A8 \u09A4\u09BE\u09B0\u09AA\u09B0 \u0995\u09BE\u0997\u099C\u099F\u09BE \u09AD\u09BE\u09B2\u09CB \u0995\u09B0\u09C7 \u099A\u09BE\u09B0 \u09AD\u09BE\u0981\u099C \u0995\u09B0\u09C7 \u09A8\u09BF\u099C\u09C7\u09B0", sub: "**\u098F\u0995\u099F\u09BE \u0995\u09BE\u0997\u099C** \u09A8\u09C7\u09A8\u0964 \u09B8\u09C7\u0996\u09BE\u09A8\u09C7 \u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09B7\u09CD\u099F\u09C7\u09B0 \u0995\u09A5\u09BE\n\u09B8\u09C1\u09A8\u09CD\u09A6\u09B0 \u0995\u09B0\u09C7 **\u09B2\u09BF\u0996\u09C1\u09A8**... \u09A4\u09BE\u09B0\u09AA\u09B0 **\u099A\u09BE\u09B0 \u09AD\u09BE\u0981\u099C** \u0995\u09B0\u09C7 \u09A8\u09BF\u099C\u09C7\u09B0" },
  { key: "v3b", start: T.V3B, dur: D("v3b"), tone: "savage", text: "\u09AD\u09C7\u09A4\u09B0 \u09A2\u09CB\u0995\u09BE\u09AF\u09BC \u09A8\u09C7\u09A8", sub: "**\u09AD\u09C7\u09A4\u09B0** \u09A2\u09CB\u0995\u09BE\u09AF\u09BC \u09A8\u09C7\u09A8!" },
  { key: "v4a", start: T.V4A, dur: D("v4a"), tone: "savage", text: "\u0986\u09AE\u09BE\u09B0 \u09A4\u09BE\u09A4\u09C7", sub: "\u0986\u09AE\u09BE\u09B0 \u09A4\u09BE\u09A4\u09C7" },
  { key: "v4b", start: T.V4B, dur: D("v4b"), tone: "savage", text: "\u09AF\u09BE\u09AF\u09BC \u0986\u09B8\u09C7 \u09A8\u09BE", sub: "\u09AF\u09BE\u09AF\u09BC \u0986\u09B8\u09C7 \u09A8\u09BE!" },
  { key: "v4c", start: T.V4C, dur: D("v4c"), tone: "savage", text: "\u09AF\u09BE\u0995\u09C7 \u09AA\u09BE\u09A0\u09BE\u09A8\u09CB \u09A6\u09B0\u0995\u09BE\u09B0 \u09A4\u09BE\u09B0\u09C7 \u099F\u09CD\u09AF\u09BE\u0997 \u09AE\u09BE\u0987\u09B0\u09BE \u09A6\u09CC\u09A1\u09BC \u09A6\u09C7\u09A8 \u09A4\u09CB", sub: "\u09AF\u09BE\u0995\u09C7 \u09AA\u09BE\u09A0\u09BE\u09A8\u09CB \u09A6\u09B0\u0995\u09BE\u09B0\u2014\u09A4\u09BE\u09B0\u09C7\n**\u099F\u09CD\u09AF\u09BE\u0997** \u09AE\u09BE\u0987\u09B0\u09BE **\u09A6\u09CC\u09A1\u09BC** \u09A6\u09C7\u09A8 \u09A4\u09CB!" }
];
var BEEPS = [
  { t: T.BEEP1, dur: T.BEEP_LEN, sub: "\u09A8\u09BF\u099C\u09C7\u09B0 **\u25AE\u25AE\u25AE\u25AE\u25AE (BEEP)**" },
  { t: T.BEEP2, dur: T.BEEP_LEN, sub: "\u0986\u09AE\u09BE\u09B0 \u09A4\u09BE\u09A4\u09C7 **\u25AE\u25AE\u25AE\u25AE\u25AE (BEEP)**" }
];
var clipEnd = (c) => c.start + c.dur;
var BEAT = 60 / T.BPM;

// src/ep/math.ts
var DEG = Math.PI / 180;
var clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
var lerp = (a, b, t) => a + (b - a) * t;
var smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
var smoother = (t) => {
  t = clamp(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
var easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
var easeIn = (t) => Math.pow(clamp(t), 3);
var easeBack = (t) => {
  t = clamp(t);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
var fract = (x) => x - Math.floor(x);
var hash = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
var vnoise = (x) => {
  const i = Math.floor(x);
  const f = x - i;
  return lerp(hash(i), hash(i + 1), smooth(f)) * 2 - 1;
};
var pulse = (t, a, b, fadeIn = 0.1, fadeOut = 0.1) => smooth((t - a) / fadeIn) * (1 - smooth((t - b) / fadeOut));
var add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
var sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
var scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var len = (a) => Math.hypot(a[0], a[1], a[2]);
var norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
var rotX = (a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [1, 0, 0, 0, c, -s, 0, s, c];
};
var rotY = (a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
};
var rotZ = (a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
};
var mmul = (a, b) => {
  const o = new Array(9).fill(0);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
};
var mapply = (m, v) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2]
];
var chain = (...ms) => ms.reduce((acc, m) => mmul(acc, m));
function solveIK(root, target, l1, l2, hint) {
  const d = sub(target, root);
  const maxR = l1 + l2 - 0.5;
  const minR = Math.abs(l1 - l2) + 1;
  const dist = clamp(len(d), minR, maxR);
  const dir = norm(d.every((v) => Math.abs(v) < 1e-6) ? [0, -1, 0] : d);
  const end = add(root, scale(dir, dist));
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let hp = sub(hint, scale(dir, dot(hint, dir)));
  if (len(hp) < 1e-4) hp = sub([0, 0, 1], scale(dir, dir[2]));
  hp = norm(hp);
  return { mid: add(add(root, scale(dir, a)), scale(hp, h)), end };
}
var cache = /* @__PURE__ */ new Map();
function hex(c) {
  let r = cache.get(c);
  if (r) return r;
  if (c.startsWith("rgb")) {
    const m = c.match(/[\d.]+/g) || ["0", "0", "0"];
    r = [parseFloat(m[0]), parseFloat(m[1]), parseFloat(m[2])];
    cache.set(c, r);
    return r;
  }
  const h = c.replace("#", "");
  const f = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
  r = [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
  cache.set(c, r);
  return r;
}
var rgbStr = (c, a = 1) => a >= 1 ? `rgb(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))})` : `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
var mixC = (a, b, t, alpha = 1) => {
  const A = hex(a), B = hex(b);
  return rgbStr([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)], alpha);
};

// src/ep/lipsync.ts
var IND = { "\u0985": "S", "\u0986": "A", "\u0987": "E", "\u0988": "E", "\u0989": "O", "\u098A": "O", "\u098B": "E", "\u098F": "E", "\u0990": "E", "\u0993": "O", "\u0994": "O" };
var SIGN = { "\u09BE": "A", "\u09BF": "E", "\u09C0": "E", "\u09C1": "O", "\u09C2": "O", "\u09C3": "E", "\u09C7": "E", "\u09C8": "E", "\u09CB": "O", "\u09CC": "O" };
var LABIAL = /* @__PURE__ */ new Set(["\u09AA", "\u09AB", "\u09AC", "\u09AD", "\u09AE"]);
var isCons = (c) => c >= "\u0995" && c <= "\u09B9" || c === "\u09A1\u09BC" || c === "\u09A2\u09BC" || c === "\u09AF\u09BC";
var VIRAMA = "\u09CD";
function textToSyllables(text) {
  const out = [];
  const cs = [...text];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (IND[c]) {
      out.push({ shape: IND[c], labial: false });
      continue;
    }
    if (isCons(c)) {
      let labial = LABIAL.has(c);
      let j = i;
      while (cs[j + 1] === VIRAMA && isCons(cs[j + 2] || "")) {
        j += 2;
        labial = labial || LABIAL.has(cs[j]);
      }
      const nx = cs[j + 1];
      if (nx === VIRAMA) {
        i = j + 1;
        continue;
      }
      if (nx && SIGN[nx]) {
        out.push({ shape: SIGN[nx], labial });
        i = j + 1;
        continue;
      }
      const wordEnd = !nx || nx === " " || nx === "," || nx === "." || nx === "\u0964";
      out.push({ shape: wordEnd ? "S" : "S", labial });
      i = j;
      continue;
    }
  }
  return out;
}
var HZ = 100;
function build(clip, env, fromAudio) {
  const cum = new Float32Array(env.length + 1);
  for (let i = 0; i < env.length; i++) cum[i + 1] = cum[i] + (env[i] > 0.12 ? 1 / HZ : 0);
  return { clip, syl: textToSyllables(clip.text), env, cum, total: cum[env.length] || 1, fromAudio };
}
function fallbackEnv(clip) {
  const n = Math.floor(clip.dur * HZ);
  const e = new Float32Array(n);
  const rate = 5.2;
  for (let i = 0; i < n; i++) {
    const t = i / HZ;
    const v = 0.5 + 0.5 * Math.sin(t * rate * Math.PI * 2);
    e[i] = 0.25 + 0.6 * v * (0.6 + 0.4 * Math.sin(t * 1.7));
  }
  return e;
}
function analyseBuffer(buf) {
  const ch = buf.getChannelData(0);
  const hop = Math.floor(buf.sampleRate / HZ);
  const n = Math.floor(ch.length / hop);
  const raw = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < hop; j++) s += ch[i * hop + j] ** 2;
    raw[i] = Math.sqrt(s / hop);
    peak = Math.max(peak, raw[i]);
  }
  const out = new Float32Array(n);
  let y = 0;
  for (let i = 0; i < n; i++) {
    const x = raw[i] / (peak || 1);
    y += (x - y) * (x > y ? 0.55 : 0.22);
    out[i] = y;
  }
  return out;
}
var LipSync = class {
  clips;
  constructor() {
    this.clips = CLIPS.map((c) => build(c, fallbackEnv(c), false));
  }
  setAudio(key, buf) {
    const i = this.clips.findIndex((c) => c.clip.key === key);
    if (i >= 0) this.clips[i] = build(this.clips[i].clip, analyseBuffer(buf), true);
  }
  /** mouth state at global time t */
  at(t) {
    for (const cl of this.clips) {
      const lt = t - cl.clip.start;
      if (lt < -0.02 || lt > cl.clip.dur + 0.15) continue;
      const idx = clamp(Math.floor(lt * HZ), 0, cl.env.length - 1);
      const e = cl.env[idx] ?? 0;
      const e2 = cl.env[clamp(idx - 8, 0, cl.env.length - 1)] ?? 0;
      const emph = clamp((e - e2) * 3);
      if (lt < 0 || lt > cl.clip.dur || e < 0.1) return { speaking: lt >= 0 && lt <= cl.clip.dur, open: 0, wide: 0, emph: 0, tone: cl.clip.tone, progress: clamp(lt / cl.clip.dur), clip: cl.clip };
      const u = clamp(cl.cum[idx] / cl.total) * cl.syl.length;
      const si = Math.min(cl.syl.length - 1, Math.floor(u));
      const fr = u - si;
      const s = cl.syl[si] || { shape: "S", labial: false };
      let open = 0.4, wide = 0;
      if (s.shape === "A") {
        open = 0.95;
        wide = 0.12;
      } else if (s.shape === "O") {
        open = 0.55;
        wide = -0.9;
      } else if (s.shape === "E") {
        open = 0.34;
        wide = 0.85;
      } else {
        open = 0.42;
        wide = -0.1;
      }
      const loud = 0.45 + 0.55 * clamp(e * 1.5);
      open *= loud;
      if (s.labial) open *= clamp((fr - 0.28) / 0.3);
      return { speaking: true, open, wide, emph, tone: cl.clip.tone, progress: clamp(lt / cl.clip.dur), clip: cl.clip };
    }
    return { speaking: false, open: 0, wide: 0, emph: 0, tone: null, progress: 0, clip: null };
  }
  /** voice envelope at global time (for beats, gestures) */
  env(t) {
    for (const cl of this.clips) {
      const lt = t - cl.clip.start;
      if (lt < 0 || lt > cl.clip.dur) continue;
      return cl.env[clamp(Math.floor(lt * HZ), 0, cl.env.length - 1)] ?? 0;
    }
    return 0;
  }
};

// src/ep/pose.ts
var BODY_DEF = {
  drop: 0,
  // crouch (px down)
  shiftX: 0,
  // pelvis lateral shift
  lean: 0,
  // torso pitch (+ forward)
  bend: 0,
  // torso side-bend
  twist: 0,
  // spine twist (yaw)
  hipTw: 0,
  // pelvis twist
  shrug: 0,
  chest: 0,
  hPitch: 0,
  // + = look down
  hYaw: 0,
  hRoll: 0,
  aAbd: 9,
  aSw: 4,
  aFl: 14,
  aTw: 0,
  aWr: 0,
  bAbd: 9,
  bSw: 4,
  bFl: 14,
  bTw: 0,
  bWr: 0,
  lift: 0,
  // root height above ground (jumps)
  tuck: 0,
  // knees tucked in flight
  gA: 1,
  gB: 1,
  gW: 1,
  // weights of gait arm swing (A,B) and gait torso motion
  grv: 0,
  // beat-groove weight
  ikAw: 0,
  ikAx: 0,
  ikAy: 900,
  ikAz: 60,
  // IK reach targets (world x, height above floor, depth)
  ikBw: 0,
  ikBx: 0,
  ikBy: 900,
  ikBz: 60
};
var FACE_DEF = {
  browAy: 0,
  browAa: 0,
  browAi: 0,
  browBy: 0,
  browBa: 0,
  browBi: 0,
  eyeA: 1,
  eyeB: 1,
  squint: 0,
  slantA: 0,
  slantB: 0,
  lookX: 0,
  lookY: 0,
  pupil: 1,
  shine: 1,
  wet: 0,
  happy: 0,
  mOpen: 0,
  mWide: 0,
  smA: 0.05,
  smB: 0.05,
  teeth: 0,
  tongue: 0,
  press: 0,
  bite: 0,
  blush: 0,
  pale: 0,
  red: 0,
  sweat: 0,
  vein: 0,
  nose: 0,
  nostril: 0,
  worry: 0,
  shades: 0,
  shadesY: 0,
  flare: 0,
  tearA: 0,
  tearB: 0,
  dropA: 0,
  dropB: 0,
  streak: 0,
  trem: 0
};
function blend(a, b, t) {
  const o = {};
  for (const k in a) o[k] = lerp(a[k], b[k] ?? a[k], t);
  return o;
}
function applyEase(e, u) {
  switch (e) {
    case "lin":
      return clamp(u);
    case "out":
      return easeOut(u);
    case "in":
      return easeIn(u);
    case "back":
      return easeBack(u);
    case "snap":
      return smooth((u - 0.82) / 0.18);
    case "smoother":
      return smoother(u);
    default:
      return smooth(u);
  }
}
var Track = class {
  keys = [];
  constructor(def, keys) {
    let cur = { ...def };
    let hands = ["relaxed", "relaxed"];
    const sorted = [...keys].sort((a, b) => a.t - b.t);
    for (const k of sorted) {
      cur = { ...cur, ...k.v || {} };
      if (k.hands) hands = [k.hands[0] ?? hands[0], k.hands[1] ?? hands[1]];
      this.keys.push({ t: k.t, v: cur, ease: k.ease ?? "smooth", hands });
    }
  }
  sample(t) {
    const ks = this.keys;
    if (t <= ks[0].t) return { v: ks[0].v, hands: ks[0].hands };
    const last = ks[ks.length - 1];
    if (t >= last.t) return { v: last.v, hands: last.hands };
    let i = 0;
    while (i < ks.length - 1 && ks[i + 1].t <= t) i++;
    const a = ks[i], b = ks[i + 1];
    const u = (t - a.t) / (b.t - a.t);
    const e = applyEase(b.ease, u);
    return { v: blend(a.v, b.v, e), hands: u > 0.55 ? b.hands : a.hands };
  }
};

// src/ep/rig.ts
var DIM = {
  hipH: 384,
  hipW: 44,
  torso: 232,
  shW: 98,
  upperArm: 118,
  foreArm: 108,
  thigh: 186,
  shin: 178,
  ankleH: 32,
  headR: 92
};
function computeSkeleton(inp) {
  const b = inp.body;
  const Rb = rotY(inp.yaw * DEG);
  const Rhip = mmul(Rb, rotY(b.hipTw * DEG));
  const Rs = chain(Rb, rotY(b.twist * DEG), rotZ(b.bend * DEG), rotX(b.lean * DEG));
  const hips = add(mapply(Rb, [b.shiftX, 0, 0]), [0, DIM.hipH - b.drop + b.lift, 0]);
  const spineTop = add(hips, mapply(Rs, [0, DIM.torso, 0]));
  const neckBase = add(spineTop, mapply(Rs, [0, 14, 0]));
  const pivot = add(neckBase, mapply(Rs, [0, 16, 4]));
  const Rh = chain(Rs, rotY(b.hYaw * DEG), rotX(b.hPitch * DEG), rotZ(b.hRoll * DEG));
  const headC = add(pivot, mapply(Rh, [0, 76, 10]));
  const shoulder = [], elbow = [], wrist = [], handDir = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const k = i === 0 ? "a" : "b";
    const abd = b[k + "Abd"], sw = b[k + "Sw"], fl = b[k + "Fl"], tw = b[k + "Tw"], wr = b[k + "Wr"];
    const sh = add(spineTop, mapply(Rs, [s * DIM.shW, -10 + b.shrug, 0]));
    const Rarm = chain(Rs, rotZ(s * abd * DEG), rotX(-sw * DEG));
    const T2 = rotY(-s * tw * DEG);
    const RT = mmul(Rarm, T2);
    const dU = mapply(Rarm, [0, -1, 0]);
    const dF = mapply(RT, [0, -Math.cos(fl * DEG), Math.sin(fl * DEG)]);
    const dH = mapply(RT, [0, -Math.cos((fl + wr) * DEG), Math.sin((fl + wr) * DEG)]);
    const elbowFK = add(sh, scale(dU, DIM.upperArm));
    const wristFK = add(elbowFK, scale(dF, DIM.foreArm));
    let el = elbowFK, wr3 = wristFK, hd = dH;
    const ik = inp.ik[i];
    if (ik && ik.w > 1e-3) {
      const tgt = [lerp(wristFK[0], ik.target[0], ik.w), lerp(wristFK[1], ik.target[1], ik.w), lerp(wristFK[2], ik.target[2], ik.w)];
      const sol = solveIK(sh, tgt, DIM.upperArm, DIM.foreArm, sub(elbowFK, sh));
      el = sol.mid;
      wr3 = sol.end;
      const fd = norm(sub(sol.end, sol.mid));
      hd = norm([lerp(dH[0], fd[0], ik.w), lerp(dH[1], fd[1], ik.w), lerp(dH[2], fd[2], ik.w)]);
    }
    shoulder.push(sh);
    elbow.push(el);
    wrist.push(wr3);
    handDir.push(hd);
  }
  const hipJ = [], knee = [], ankle = [], footU = [], footN = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const hj = add(hips, mapply(Rhip, [s * DIM.hipW, -6, 0]));
    const f = inp.feet[i];
    const Rf = rotY(f.yaw * DEG);
    const hint = mapply(Rf, [s * 0.12, 0, 1]);
    const sol = solveIK(hj, f.p, DIM.thigh, DIM.shin, hint);
    const p = f.pitch * DEG;
    hipJ.push(hj);
    knee.push(sol.mid);
    ankle.push(sol.end);
    footU.push(mapply(Rf, [0, Math.sin(p), Math.cos(p)]));
    footN.push(mapply(Rf, [0, Math.cos(p), -Math.sin(p)]));
  }
  return {
    yaw: inp.yaw,
    Rb,
    Rs,
    Rh,
    hips,
    spineTop,
    neckBase,
    pivot,
    headC,
    hipJ,
    knee,
    ankle,
    footU,
    footN,
    shoulder,
    elbow,
    wrist,
    handDir
  };
}
var STYLES = {
  sad: { D: 320, s: 0.68, lift: 30, bob: 8, flight: false, sway: 9, armAmp: 5, lean: 8, baseDrop: 8, hipTw: 3, twist: 3, elbow: 18, lat: 38, headNod: 3, shrug: -6 },
  walk: { D: 470, s: 0.62, lift: 46, bob: 13, flight: false, sway: 14, armAmp: 24, lean: 3, baseDrop: 7, hipTw: 7, twist: 8, elbow: 26, lat: 32, headNod: 2, shrug: 0 },
  strut: { D: 480, s: 0.62, lift: 52, bob: 15, flight: false, sway: 24, armAmp: 22, lean: -4, baseDrop: 8, hipTw: 11, twist: 12, elbow: 40, lat: 36, headNod: 4, shrug: 4 },
  run: { D: 800, s: 0.36, lift: 130, bob: 42, flight: true, sway: 7, armAmp: 62, lean: 20, baseDrop: 44, hipTw: 8, twist: 14, elbow: 88, lat: 24, headNod: 3, shrug: 0 }
};
var STAND_LAT = 40;
var ease2 = (v) => v * 0.45 + smooth(v) * 0.55;
function footCycle(st, ph) {
  const f = (ph % 1 + 1) % 1;
  const S = st.D * st.s;
  if (f < st.s) {
    const u = f / st.s;
    const pitch = u < 0.14 ? lerp(16, 0, u / 0.14) : u > 0.62 ? lerp(0, -32, (u - 0.62) / 0.38) : 0;
    return { x: S / 2 - S * u, y: 0, pitch, stance: true };
  }
  const v = (f - st.s) / (1 - st.s);
  return { x: -S / 2 + S * ease2(v), y: st.lift * Math.pow(Math.sin(Math.PI * v), 0.85), pitch: lerp(-32, 16, smooth(v)), stance: false };
}
function ankleHeight(pitchDeg) {
  const p = pitchDeg * DEG;
  return p >= 0 ? DIM.ankleH * Math.cos(p) + 30 * Math.sin(p) : DIM.ankleH * Math.cos(p) + 66 * Math.sin(-p);
}
function footTarget(yaw, side, lat, fx, fy, pitch, lift) {
  const Rf = rotY(yaw * DEG);
  return { p: mapply(Rf, [side * lat, ankleHeight(pitch) + fy + lift, fx]), pitch, yaw };
}
function standFeet(yaw, lift = 0, tuck = 0) {
  const mk = (s) => {
    const t = footTarget(yaw, s, STAND_LAT, 0, 0, 0, lift);
    t.p = [t.p[0], t.p[1] + tuck * 150, t.p[2]];
    t.pitch = -tuck * 30;
    return t;
  };
  return [mk(1), mk(-1)];
}
function gaitPose(styleName, phase, yaw, liftRamp, amp) {
  const st = STYLES[styleName];
  const A = footCycle(st, phase);
  const B = footCycle(st, phase + 0.5);
  const lat = lerp(STAND_LAT, st.lat, amp);
  const fa = footTarget(yaw, 1, lat, A.x, A.y * liftRamp, lerp(0, A.pitch, amp), 0);
  const fb = footTarget(yaw, -1, lat, B.x, B.y * liftRamp, lerp(0, B.pitch, amp), 0);
  const S2 = st.D * st.s / 2;
  const xnA = A.x / S2;
  const xnB = B.x / S2;
  const c = Math.cos(4 * Math.PI * (phase - st.s / 2));
  const bob = st.flight ? st.bob * (0.5 + 0.5 * c) : st.bob * (0.5 - 0.5 * c);
  const body = {
    drop: (st.baseDrop + bob) * amp,
    shiftX: st.sway * Math.sin(2 * Math.PI * phase) * amp,
    lean: st.lean * amp,
    hipTw: -st.hipTw * xnA * amp,
    twist: st.twist * xnA * amp,
    shrug: st.shrug * amp,
    aSw: -st.armAmp * xnA * amp,
    bSw: -st.armAmp * xnB * amp,
    aFl: st.elbow * amp + 10 * Math.max(0, xnA) * amp,
    bFl: st.elbow * amp + 10 * Math.max(0, xnB) * amp,
    aAbd: 4 * amp,
    bAbd: 4 * amp
  };
  return { feet: [fa, fb], body };
}
var startPhase = (styleName) => (1 + STYLES[styleName].s) / 2;

// src/ep/face.ts
var R = DIM.headR;
var TAU = Math.PI * 2;
function drawHead(ctx, env, sk, vis, hx, hy) {
  const M = sk.Rh;
  const f = vis.face;
  const HK = 1.17;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(HK, HK);
  ctx.translate(-hx, -hy);
  const pr = (p) => {
    const q = mapply(M, p);
    return { x: hx + q[0] * R, y: hy - q[1] * R, z: q[2] };
  };
  const rollA = Math.atan2(M[1], M[4]);
  const facing = M[8];
  const front = facing > -0.08;
  const ell = (c, rad) => {
    const q = [[], []];
    for (let r = 0; r < 2; r++) for (let c2 = 0; c2 < 3; c2++) q[r][c2] = M[r * 3 + c2] * rad[c2];
    const A00 = q[0][0] ** 2 + q[0][1] ** 2 + q[0][2] ** 2;
    const A11 = q[1][0] ** 2 + q[1][1] ** 2 + q[1][2] ** 2;
    const A01 = q[0][0] * q[1][0] + q[0][1] * q[1][1] + q[0][2] * q[1][2];
    const tr = A00 + A11, det = A00 * A11 - A01 * A01;
    const disc = Math.sqrt(Math.max(0, (tr / 2) ** 2 - det));
    const l1 = Math.sqrt(Math.max(1e-4, tr / 2 + disc)), l2 = Math.sqrt(Math.max(1e-4, tr / 2 - disc));
    const th = 0.5 * Math.atan2(2 * A01, A00 - A11);
    const p = pr(c);
    return ellipseB(p.x, p.y, l1 * R, l2 * R, -th);
  };
  const FC = [0, -0.04, 0.1];
  const FR = [0.86, 0.97, 0.9];
  const surf = (lon, lat) => {
    const a = lon * Math.PI / 180, b = lat * Math.PI / 180;
    const ux = Math.sin(a) * Math.cos(b), uy = Math.sin(b), uz = Math.cos(a) * Math.cos(b);
    const p = pr([FC[0] + FR[0] * ux, FC[1] + FR[1] * uy, FC[2] + FR[2] * uz]);
    const n = mapply(M, [ux / FR[0], uy / FR[1], uz / FR[2]]);
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    return { x: p.x, y: p.y, nx: n[0] / l, ny: n[1] / l, nz: n[2] / l };
  };
  const place = (s, fn) => {
    ctx.save();
    ctx.translate(s.x, s.y);
    const d = Math.atan2(-s.ny, s.nx);
    const k = clamp(s.nz, 0.22, 1);
    ctx.rotate(d);
    ctx.scale(k, 1);
    ctx.rotate(-d);
    ctx.rotate(rollA);
    fn();
    ctx.restore();
  };
  const jawDrop = f.mOpen * 0.16;
  const faceB = unionB(
    ell(FC, FR),
    ell([0, -0.5 - jawDrop, 0.14], [0.6, 0.52 + jawDrop * 0.6, 0.64]),
    ell([0, -0.1 - jawDrop * 0.2, 0.2], [0.8, 0.9, 0.9])
  );
  const nb = pr([0, -0.04, 0.9]), nt = pr([0, -0.2, 1.13]);
  const noseB = capsuleB(nb.x, nb.y, 0.115 * R, nt.x, nt.y, 0.1 * R);
  const faceAll = unionB(faceB, noseB);
  const hairMassB = ell([0, 0.1, -0.1], [1.05, 1.06, 1]);
  const ears = [1, -1].map((s) => {
    const p = pr([s * 0.94, -0.1, -0.02]);
    const n = mapply(M, [s, 0, 0]);
    return { s, p, nz: n[2] };
  });
  const drawEar = (e) => {
    const wv = 11 + 17 * Math.abs(e.nz);
    paint(ctx, env, ellipseB(e.p.x, e.p.y, wv, 25, rollA), COL.skin, { sd: 5, ow: 4 });
    if (Math.abs(e.nz) > 0.45) {
      ctx.fillStyle = env.sh(COL.skin);
      ctx.beginPath();
      ctx.ellipse(e.p.x + e.s * 2, e.p.y + 2, wv * 0.45, 13, rollA, 0, TAU);
      ctx.fill();
    }
  };
  const lagX = vis.hair[0], lagY = vis.hair[1];
  const strands = [
    { b: [-0.66, 0.6, 0.35], t: [-0.9, 0.1, 0.6], r0: 0.15, r1: 0.05, lag: 0.5 },
    { b: [-0.45, 0.8, 0.5], t: [-0.55, 0.36, 0.92], r0: 0.17, r1: 0.05, lag: 0.7 },
    { b: [-0.12, 0.9, 0.42], t: [-0.2, 0.4, 0.98], r0: 0.18, r1: 0.05, lag: 0.8 },
    { b: [0.2, 0.92, 0.4], t: [0.22, 0.44, 0.98], r0: 0.18, r1: 0.05, lag: 0.85 },
    { b: [0.48, 0.82, 0.46], t: [0.55, 0.32, 0.92], r0: 0.17, r1: 0.05, lag: 0.7 },
    { b: [0.7, 0.58, 0.36], t: [0.92, 0.12, 0.6], r0: 0.15, r1: 0.05, lag: 0.5 }
  ];
  const tufts = [
    { b: [-0.32, 0.95, 0.12], t: [-0.46, 1.3, 0.2], r0: 0.2, r1: 0.04, lag: 1 },
    { b: [0.02, 1, 0.16], t: [0.08, 1.42, 0.3], r0: 0.22, r1: 0.04, lag: 1.25 },
    { b: [0.34, 0.95, 0.1], t: [0.5, 1.28, 0.2], r0: 0.2, r1: 0.04, lag: 1 },
    { b: [0.62, 0.8, -0.1], t: [0.88, 1.06, -0.05], r0: 0.17, r1: 0.04, lag: 0.8 },
    { b: [-0.62, 0.8, -0.1], t: [-0.88, 1.04, -0.05], r0: 0.17, r1: 0.04, lag: 0.8 }
  ];
  const drawStrand = (s) => {
    const b = pr(s.b), t = pr(s.t);
    const lx = lagX * s.lag, ly = lagY * s.lag;
    paint(ctx, env, capsuleB(b.x, b.y, s.r0 * R, t.x + lx, t.y + ly, s.r1 * R), COL.hair, { sd: 5, ow: 3.5 });
  };
  const eyeCenter = [hx, hy];
  const faceDraw = () => {
    paint(ctx, env, faceAll, COL.skin, { sd: 13 });
    const S = new Path2D();
    faceAll(S, 0, 0, 0);
    ctx.save();
    ctx.clip(S);
    if (f.red > 0.01) {
      ctx.fillStyle = `rgba(255,50,30,${0.42 * f.red})`;
      ctx.fill(S);
    }
    if (f.pale > 0.01) {
      ctx.fillStyle = `rgba(225,235,255,${0.34 * f.pale})`;
      ctx.fill(S);
    }
    ctx.restore();
    features();
  };
  const features = () => {
    if (f.blush > 0.01) {
      for (const s of [1, -1]) {
        const c = surf(s * 47, -22);
        if (c.nz > 0.1) place(c, () => {
          ctx.fillStyle = `rgba(232,70,86,${0.5 * f.blush})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, 25, 14, 0, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = `rgba(150,30,50,${0.55 * f.blush})`;
          ctx.lineWidth = 2.4;
          ctx.lineCap = "round";
          for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.moveTo(i * 9 - 3, 5);
            ctx.lineTo(i * 9 + 3, -5);
            ctx.stroke();
          }
        });
      }
    }
    if (f.worry > 0.05) {
      const c = surf(0, 40);
      if (c.nz > 0.1) place(c, () => {
        ctx.strokeStyle = env.sh(COL.skin);
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.globalAlpha = clamp(f.worry);
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(-26 + i * 2, -6 + i * 9);
          ctx.quadraticCurveTo(0, -11 + i * 9, 26 - i * 2, -6 + i * 9);
          ctx.stroke();
        }
      });
    }
    if (f.shades < 0.98 || f.shadesY > 2) {
      for (const s of [1, -1]) {
        const c = surf(s * 31, 2);
        if (c.nz > 0.1) {
          if (s === 1) eyeCenter[0] = c.x, eyeCenter[1] = c.y;
          place(c, () => drawEye(ctx, env, s, f, s === 1 ? f.eyeA : f.eyeB, s === 1 ? f.slantA : f.slantB, vis.time));
        }
      }
    }
    for (const s of [1, -1]) {
      const c = surf(s * 31, 26);
      if (c.nz > 0.1) place(c, () => drawBrow(ctx, s, f, s === 1 ? "A" : "B"));
    }
    {
      const c = surf(0, -15);
      if (c.nz > 0.12) place(c, () => {
        ctx.fillStyle = env.sh(COL.skin);
        ctx.beginPath();
        ctx.ellipse(-env.L[0] * -4, 9, 14 + f.nostril * 3, 7, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = env.outline;
        ctx.lineWidth = 3.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-9, 11 - f.nose * 4);
        ctx.quadraticCurveTo(0, 17 - f.nose * 5, 9, 11 - f.nose * 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-3, -16);
        ctx.quadraticCurveTo(-7, -2, -8, 8);
        ctx.stroke();
        if (f.nose > 0.1) {
          ctx.lineWidth = 3;
          ctx.globalAlpha = clamp(f.nose);
          ctx.beginPath();
          ctx.moveTo(-12, -9);
          ctx.quadraticCurveTo(0, -14, 12, -9);
          ctx.stroke();
        }
      });
    }
    const mc = surf(0, -47);
    mouthPos[0] = mc.x;
    mouthPos[1] = mc.y;
    if (mc.nz > 0.05) place(mc, () => drawMouth(ctx, env, f));
    if (f.vein > 0.05) {
      const c = surf(64, 30);
      if (c.nz > 0.1) place(c, () => {
        ctx.strokeStyle = "#d9242f";
        ctx.lineWidth = 4.2;
        ctx.lineCap = "round";
        ctx.globalAlpha = clamp(f.vein);
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2 + 0.4;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 9, a + 2.2, a + 4.2);
          ctx.stroke();
        }
      });
    }
    if (f.sweat > 0.05) {
      const c = surf(-66, 26);
      if (c.nz > 0.1) place(c, () => {
        for (let i = 0; i < 2; i++) {
          const k = (vis.time * (0.9 + i * 0.4) + i * 0.5) % 1;
          ctx.globalAlpha = clamp(f.sweat) * (1 - k * k);
          tearDrop(ctx, -4 + i * 15, -16 + k * 66 + i * 12, 0.9);
        }
      });
    }
    for (const s of [1, -1]) {
      const tv = s === 1 ? f.tearA : f.tearB;
      if (tv > 0.01 || f.streak > 0.02) {
        const c = surf(s * 31, 2);
        if (c.nz > 0.1) place(c, () => {
          const yEnd = 108;
          const e = clamp(tv);
          if (f.streak > 0.02) {
            ctx.strokeStyle = `rgba(190,228,255,${0.6 * f.streak})`;
            ctx.lineWidth = 3.4;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(s * 2, 24);
            ctx.quadraticCurveTo(s * 8, 60, s * 4, yEnd - 4);
            ctx.stroke();
          }
          if (tv > 0.01 && tv < 1.02) {
            const y = 24 + (yEnd - 24) * (e * e * (3 - 2 * e) * 0.6 + e * 0.4);
            const x = s * (2 + 6 * Math.sin(e * 3));
            ctx.strokeStyle = "rgba(190,228,255,0.55)";
            ctx.lineWidth = 3.2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(s * 2, 24);
            ctx.quadraticCurveTo(s * 8, (24 + y) / 2, x, y);
            ctx.stroke();
            tearDrop(ctx, x, y, 1.15 - 0.25 * e);
          }
        });
      }
    }
  };
  const mouthPos = [hx, hy];
  const chinP = pr([0, -1.04 - jawDrop * 0.4, 0.45]);
  const chin = [chinP.x, chinP.y];
  if (front) {
    paint(ctx, env, hairMassB, COL.hair, { sd: 14 });
    for (const e of ears) if (e.p.z < 0.05) drawEar(e);
    faceDraw();
    if (f.shades > 0.01) drawShades(ctx, env, f, surf, pr, ears, M);
    for (const e of ears) if (e.p.z >= 0.05) drawEar(e);
    const all = [...strands, ...tufts].map((s) => ({ s, z: pr(s.b)["z"] }));
    all.sort((a, b) => a.z - b.z);
    for (const a of all) if (a.z > -0.35) drawStrand(a.s);
  } else {
    faceDraw();
    for (const e of ears) drawEar(e);
    paint(ctx, env, hairMassB, COL.hair, { sd: 14 });
    for (const s of tufts) drawStrand(s);
    const sw = pr([0.15, 0.2, -0.98]);
    ctx.strokeStyle = env.sh(COL.hair);
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, 26, 0.4, 4.3);
    ctx.stroke();
  }
  for (const [i, dv] of [f.dropA, f.dropB].entries()) {
    if (dv > 0.5) {
      const s = i === 0 ? 1 : -1;
      ctx.save();
      ctx.globalAlpha = clamp(1 - dv / 420);
      ctx.translate(chin[0] + s * 9, chin[1] + dv);
      tearDrop(ctx, 0, 0, 1.2);
      ctx.restore();
    }
  }
  ctx.restore();
  const tf = (p) => [hx + (p[0] - hx) * HK, hy + (p[1] - hy) * HK];
  return { mouth: tf(mouthPos), chin: tf(chin), eye: tf(eyeCenter) };
}
function tearDrop(ctx, x, y, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.bezierCurveTo(8, -2, 10, 4, 10, 7);
  ctx.arc(0, 7, 10, 0, Math.PI, false);
  ctx.bezierCurveTo(-10, 4, -8, -2, 0, -12);
  ctx.closePath();
  ctx.fillStyle = "rgba(168,214,255,0.95)";
  ctx.fill();
  ctx.strokeStyle = "#2b4a78";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.beginPath();
  ctx.ellipse(-3.5, 4, 2.6, 4, 0.3, 0, TAU);
  ctx.fill();
  ctx.restore();
}
function drawEye(ctx, env, s, f, open, slant, time) {
  const EW = 22, EH = 27;
  const o = clamp(open, 0, 1.25);
  const sq = f.squint;
  const happy = f.happy;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (o < 0.1 || happy > 0.75) {
    ctx.strokeStyle = env.outline;
    ctx.lineWidth = 6;
    ctx.beginPath();
    const arch = happy > 0.5 ? -15 * happy : 9;
    ctx.moveTo(-EW, 2 + slant * 0.3 * s * -1);
    ctx.quadraticCurveTo(0, 2 + arch, EW, 2 + slant * 0.3 * s);
    ctx.stroke();
    if (f.wet > 0.3) {
      ctx.strokeStyle = `rgba(190,228,255,${0.8 * f.wet})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-EW * 0.7, 10);
      ctx.quadraticCurveTo(0, 10 + arch, EW * 0.7, 10);
      ctx.stroke();
    }
    return;
  }
  const open1 = Math.min(o, 1);
  const lidTop = (x) => -EH + (1 - open1) * 2 * EH * 0.92 + slant * (-s * x / EW) + (1 - happy) * 0 - Math.max(0, o - 1) * 8;
  const lidBot = (x) => EH - sq * EH * 0.62 + happy * 0 - Math.abs(x) * 0;
  const ellTop = (x) => -EH * Math.sqrt(Math.max(0, 1 - (x / EW) ** 2));
  const ellBot = (x) => EH * Math.sqrt(Math.max(0, 1 - (x / EW) ** 2));
  const E = new Path2D();
  E.ellipse(0, 0, EW, EH, 0, 0, TAU);
  ctx.save();
  ctx.clip(E);
  ctx.fillStyle = "#fbfaf6";
  ctx.fillRect(-EW - 2, -EH - 2, EW * 2 + 4, EH * 2 + 4);
  const ix = clamp(f.lookX, -1, 1) * 8.5, iy = clamp(f.lookY, -1, 1) * 8;
  ctx.fillStyle = "#4a2a17";
  ctx.beginPath();
  ctx.arc(ix, iy, 15, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#7a4a26";
  ctx.beginPath();
  ctx.arc(ix, iy + 4, 11.5, 0.15, Math.PI - 0.15);
  ctx.fill();
  ctx.fillStyle = "#0a0608";
  ctx.beginPath();
  ctx.arc(ix, iy, 7.2 * clamp(f.pupil, 0.35, 1.6), 0, TAU);
  ctx.fill();
  const sh = clamp(f.shine, 0, 1.3);
  if (sh > 0.02) {
    ctx.fillStyle = `rgba(255,255,255,${clamp(sh)})`;
    ctx.beginPath();
    ctx.arc(ix + env.L[0] * 6.2, iy + env.L[1] * 6.2, 4.8 * sh, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ix - env.L[0] * 5, iy - env.L[1] * 5 + 2, 2.4 * sh, 0, TAU);
    ctx.fill();
    if (sh > 1.05) {
      ctx.beginPath();
      ctx.arc(ix - 2, iy + 4, 3.2, 0, TAU);
      ctx.fill();
    }
  }
  if (f.wet > 0.02) {
    ctx.fillStyle = `rgba(170,214,255,${0.62 * f.wet})`;
    ctx.beginPath();
    ctx.ellipse(0, lidBot(0) - 2, EW, 8 + 6 * f.wet, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.9 * f.wet})`;
    ctx.beginPath();
    ctx.ellipse(-8, lidBot(0) - 8, 6, 2.2, -0.1, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ix + 5, iy + 8, 2.2 + 2 * f.wet, 0, TAU);
    ctx.fill();
  }
  const skin = env.c(COL.skin);
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(-EW - 3, -EH - 6);
  for (let i = 0; i <= 12; i++) {
    const x = -EW - 3 + (EW * 2 + 6) * i / 12;
    ctx.lineTo(x, lidTop(x));
  }
  ctx.lineTo(EW + 3, -EH - 6);
  ctx.closePath();
  ctx.fill();
  if (sq > 0.02) {
    ctx.beginPath();
    ctx.moveTo(-EW - 3, EH + 6);
    for (let i = 0; i <= 12; i++) {
      const x = -EW - 3 + (EW * 2 + 6) * i / 12;
      ctx.lineTo(x, lidBot(x));
    }
    ctx.lineTo(EW + 3, EH + 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = env.outline;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const x = -EW + EW * 2 * i / 14;
    const y = Math.max(lidTop(x), ellTop(x));
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(s * EW, Math.max(lidTop(s * EW), ellTop(s * EW)) + 1);
  ctx.lineTo(s * (EW + 6), lidTop(s * EW) - 4 - (1 - open1) * 2);
  ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const x = -EW * 0.92 + EW * 1.84 * i / 14;
    const y = Math.min(lidBot(x), ellBot(x));
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  void time;
}
function drawBrow(ctx, s, f, side) {
  const y = side === "A" ? f.browAy : f.browBy;
  const a = side === "A" ? f.browAa : f.browBa;
  const inn = side === "A" ? f.browAi : f.browBi;
  ctx.save();
  ctx.translate(0, -y);
  ctx.rotate(-s * a * (Math.PI / 180));
  const xi = -s * 27, xo = s * 27;
  const yi = -inn, yo = 0;
  ctx.fillStyle = COL.hair;
  ctx.beginPath();
  ctx.moveTo(xi, yi - 5);
  ctx.quadraticCurveTo(0, -13 + (yi + yo) / 2, xo, yo - 3);
  ctx.lineTo(xo, yo + 2);
  ctx.quadraticCurveTo(0, -1 + (yi + yo) / 2, xi, yi + 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
function drawMouth(ctx, env, f) {
  const open = clamp(f.mOpen, 0, 1.2);
  const wide = f.mWide;
  const hw = wide >= 0 ? 24 * (1 + 0.38 * wide) : 24 * (1 + 0.58 * wide);
  const yA = -f.smA * 12 + f.press * 1, yB = -f.smB * 12 + f.press * 1;
  const mean = (yA + yB) / 2;
  const avgSm = (f.smA + f.smB) / 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (open < 0.06) {
    const ym = mean + 10 * clamp(avgSm, -1, 1) * (1 - f.press * 0.85);
    ctx.strokeStyle = env.outline;
    ctx.lineWidth = 5.2 + f.press * 1.4;
    ctx.beginPath();
    ctx.moveTo(-hw, yB);
    ctx.quadraticCurveTo(0, ym + (yA + yB) * 0, hw, yA);
    ctx.stroke();
    if (f.bite > 0.1) {
      ctx.fillStyle = "#fbfaf6";
      ctx.strokeStyle = env.outline;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-11, ym - 6, 22, 11, 3);
      ctx.fill();
      ctx.stroke();
    }
    if (avgSm > 0.35) {
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = env.sh(COL.skin);
      for (const s of [1, -1]) {
        ctx.beginPath();
        ctx.arc(s * (hw + 8), (s === 1 ? yA : yB) - 2, 11, s === 1 ? -0.9 : Math.PI - 2.2, s === 1 ? 0.9 : Math.PI + 0.9, s !== 1);
        ctx.stroke();
      }
    }
    return;
  }
  const openH = 34 * open;
  const yU = mean - 3 - 3 * (1 - open) + (avgSm < 0 ? 3 : 0);
  const yL = mean + openH * 1.8;
  const P = new Path2D();
  P.moveTo(-hw, yB);
  P.quadraticCurveTo(0, yU * 1.2, hw, yA);
  P.quadraticCurveTo(0, yL, -hw, yB);
  P.closePath();
  ctx.save();
  ctx.clip(P);
  ctx.fillStyle = env.c(COL.mouth);
  ctx.fillRect(-hw - 5, -60, hw * 2 + 10, 150);
  if (f.teeth > 0.02 || open > 0.25) {
    const th = 8 + 12 * clamp(f.teeth);
    ctx.fillStyle = "#fbfaf6";
    ctx.beginPath();
    ctx.moveTo(-hw, yB - 6);
    ctx.lineTo(hw, yA - 6);
    ctx.lineTo(hw, yA + th * 0.6);
    ctx.quadraticCurveTo(0, yU * 1.2 + th * 1.3, -hw, yB + th * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(40,20,30,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, yU * 1.2 - 2);
    ctx.lineTo(0, yU * 1.2 + th * 1.2);
    ctx.stroke();
  }
  ctx.fillStyle = env.c(COL.tongue);
  ctx.beginPath();
  ctx.ellipse(0, mean + openH * 1.25, hw * 0.55, 8 + openH * 0.32 + f.tongue * 8, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = env.outline;
  ctx.lineWidth = 5;
  ctx.stroke(P);
}
function drawShades(ctx, env, f, surf, pr, ears, M) {
  const mid = surf(0, 0);
  const rollA = Math.atan2(M[1], M[4]);
  const lift = f.shadesY;
  const a = clamp(f.shades);
  ctx.save();
  ctx.globalAlpha = a;
  for (const e of ears) {
    const s = surf(e.s * 31, 0);
    if (s.nz > -0.4) {
      ctx.strokeStyle = env.outline;
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      const lx = s.x + e.s * 31 * 0, ly = s.y - lift;
      ctx.beginPath();
      ctx.moveTo(lx + e.s * 6, ly - 2);
      ctx.lineTo(e.p.x, e.p.y - 8 - lift);
      ctx.stroke();
    }
  }
  for (const s of [1, -1]) {
    const c = surf(s * 31, -1);
    if (c.nz < 0.08) continue;
    ctx.save();
    ctx.translate(c.x, c.y - lift);
    const d = Math.atan2(-c.ny, c.nx);
    const k = clamp(c.nz, 0.22, 1);
    ctx.rotate(d);
    ctx.scale(k, 1);
    ctx.rotate(-d);
    ctx.rotate(rollA + (lift > 1 ? Math.sin(lift * 0.02) * 0.3 : 0));
    const lens = polyB([[-35, -22], [35, -24], [34, 6], [18, 24], [-18, 24], [-35, 8]], true);
    paint(ctx, env, lens, COL.lens, { sd: 4, ow: 5, shadowHex: "#1d1a30", rim: false });
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.beginPath();
    ctx.moveTo(-24, -14);
    ctx.lineTo(-10, -14);
    ctx.lineTo(-22, 8);
    ctx.lineTo(-30, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(1, -14);
    ctx.lineTo(-11, 8);
    ctx.lineTo(-16, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const b1 = surf(-6, -1), b2 = surf(6, -1);
  if (b1.nz > 0.3) {
    ctx.strokeStyle = env.outline;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(b1.x, b1.y - lift - 8);
    ctx.lineTo(b2.x, b2.y - lift - 8);
    ctx.stroke();
  }
  if (f.flare > 0.02) {
    const c = surf(-31, -10);
    ctx.translate(c.x - 6, c.y - 8 - lift);
    ctx.fillStyle = `rgba(255,255,255,${clamp(f.flare)})`;
    const L = 46 * f.flare;
    ctx.beginPath();
    ctx.moveTo(0, -L);
    ctx.quadraticCurveTo(4, -4, L, 0);
    ctx.quadraticCurveTo(4, 4, 0, L);
    ctx.quadraticCurveTo(-4, 4, -L, 0);
    ctx.quadraticCurveTo(-4, -4, 0, -L);
    ctx.fill();
  }
  ctx.restore();
  void mid;
  void lerp;
}

// src/ep/draw.ts
function makeEnv(o = {}) {
  const L = o.L ?? [-0.86, -0.5];
  const n = Math.hypot(L[0], L[1]);
  const mul = o.mul ?? [1, 1, 1];
  const addc = o.add ?? [0, 0, 0];
  return {
    L: [L[0] / n, L[1] / n],
    mul,
    add: addc,
    rim: o.rim ?? null,
    rimW: o.rimW ?? 5,
    outline: "#120d16",
    ow: o.ow ?? 5,
    c(h) {
      const b = hex(h);
      return rgbStr([b[0] * mul[0] + addc[0], b[1] * mul[1] + addc[1], b[2] * mul[2] + addc[2]]);
    },
    sh(h) {
      const b = hex(h);
      return rgbStr([b[0] * 0.66 * mul[0] + addc[0] * 0.6, b[1] * 0.62 * mul[1] + addc[1] * 0.6, b[2] * 0.78 * mul[2] + addc[2] * 0.7]);
    }
  };
}
var COL = {
  skin: "#c98558",
  hair: "#1c1826",
  hoodie: "#f6ab2c",
  pants: "#34498f",
  shoe: "#f5f2ea",
  sole: "#d8392f",
  gold: "#ffd23f",
  lens: "#0c0b14",
  mouth: "#4a0f1a",
  tongue: "#e0607a",
  cream: "#f3eee2",
  white: "#ffffff"
};
var TAU2 = Math.PI * 2;
function ellipseB(x, y, rx, ry, rot = 0) {
  return (p, ox, oy, g2) => {
    p.moveTo(x + ox + (rx + g2) * Math.cos(rot), y + oy + (rx + g2) * Math.sin(rot));
    p.ellipse(x + ox, y + oy, rx + g2, ry + g2, rot, 0, TAU2, true);
  };
}
function capsuleB(x1, y1, r1, x2, y2, r2) {
  return (p, ox, oy, g2) => {
    const ax = x1 + ox, ay = y1 + oy, bx = x2 + ox, by = y2 + oy;
    const R1 = r1 + g2, R2 = r2 + g2;
    p.moveTo(ax + R1, ay);
    p.arc(ax, ay, R1, 0, TAU2, true);
    p.moveTo(bx + R2, by);
    p.arc(bx, by, R2, 0, TAU2, true);
    const dx = bx - ax, dy = by - ay;
    const L = Math.hypot(dx, dy);
    if (L < 0.5) return;
    const th = Math.atan2(dy, dx);
    const a = Math.acos(clamp((R1 - R2) / L, -1, 1));
    const p1 = [ax + R1 * Math.cos(th + a), ay + R1 * Math.sin(th + a)];
    const p2 = [bx + R2 * Math.cos(th + a), by + R2 * Math.sin(th + a)];
    const p3 = [bx + R2 * Math.cos(th - a), by + R2 * Math.sin(th - a)];
    const p4 = [ax + R1 * Math.cos(th - a), ay + R1 * Math.sin(th - a)];
    polyPath(p, [p1, p2, p3, p4]);
  };
}
function polyPath(p, pts) {
  let A = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    A += a[0] * b[1] - b[0] * a[1];
  }
  const q = A > 0 ? [...pts].reverse() : pts;
  p.moveTo(q[0][0], q[0][1]);
  for (let i = 1; i < q.length; i++) p.lineTo(q[i][0], q[i][1]);
  p.closePath();
}
function smoothClosed(p, pts) {
  let A = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    A += a[0] * b[1] - b[0] * a[1];
  }
  const q = A > 0 ? [...pts].reverse() : pts;
  const n = q.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(q[n - 1], q[0]);
  p.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(q[i], q[(i + 1) % n]);
    p.quadraticCurveTo(q[i][0], q[i][1], m[0], m[1]);
  }
  p.closePath();
}
function polyB(pts, smoothed = false) {
  return (p, ox, oy, g2) => {
    let cx = 0, cy = 0;
    for (const q of pts) {
      cx += q[0];
      cy += q[1];
    }
    cx /= pts.length;
    cy /= pts.length;
    const out = pts.map((q) => {
      const dx = q[0] - cx, dy = q[1] - cy;
      const l = Math.hypot(dx, dy) || 1;
      return [q[0] + ox + dx / l * g2, q[1] + oy + dy / l * g2];
    });
    if (smoothed) smoothClosed(p, out);
    else polyPath(p, out);
  };
}
function unionB(...bs) {
  return (p, ox, oy, g2) => {
    for (const b of bs) b(p, ox, oy, g2);
  };
}
function paint(ctx, env, build2, base2, o = {}) {
  const ow = o.ow ?? env.ow;
  if (!o.noOutline) {
    const po = new Path2D();
    build2(po, 0, 0, ow);
    ctx.fillStyle = env.outline;
    ctx.fill(po);
  }
  const S = new Path2D();
  build2(S, 0, 0, 0);
  if (o.flat) {
    ctx.fillStyle = env.c(base2);
    ctx.fill(S);
    return;
  }
  ctx.save();
  ctx.clip(S);
  if (env.rim && o.rim !== false) {
    ctx.fillStyle = env.rim;
    ctx.fill(S);
    ctx.translate(-env.L[0] * env.rimW, -env.L[1] * env.rimW);
  }
  ctx.fillStyle = o.shadowHex ? env.c(o.shadowHex) : env.sh(base2);
  ctx.fill(S);
  const sd = o.sd ?? 8;
  const T2 = new Path2D();
  build2(T2, env.L[0] * sd, env.L[1] * sd, 0);
  ctx.fillStyle = env.c(base2);
  ctx.fill(T2);
  ctx.restore();
}
function drawHand(ctx, env, x, y, ang, flip, type, sc = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(sc, flip * sc);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const lx = env.L[0] * ca + env.L[1] * sa;
  const ly = (-env.L[0] * sa + env.L[1] * ca) * flip;
  const e2 = { ...env, L: [lx, ly], ow: env.ow * 0.8, rimW: env.rimW * 0.8 };
  const k = COL.skin;
  const fingers = (list, r) => {
    for (const f of list) paint(ctx, e2, capsuleB(f[0], f[1], r, f[2], f[3], r * 0.92), k, { sd: 3, ow: 3.5 });
  };
  switch (type) {
    case "fist":
    case "grip": {
      paint(ctx, e2, ellipseB(20, 0, 22, 19), k, { sd: 5 });
      ctx.strokeStyle = env.outline;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      for (const yy of [-9, 0, 9]) {
        ctx.beginPath();
        ctx.moveTo(26, yy);
        ctx.lineTo(37, yy + 1);
        ctx.stroke();
      }
      paint(ctx, e2, capsuleB(10, -12, 7.5, 28, -14, 6.5), k, { sd: 3, ow: 3.5 });
      break;
    }
    case "point": {
      paint(ctx, e2, ellipseB(14, 2, 18, 16), k, { sd: 5 });
      fingers([[24, 10, 33, 12], [20, 16, 29, 18]], 6.5);
      paint(ctx, e2, capsuleB(10, -12, 7, 26, -12, 6), k, { sd: 3, ow: 3.5 });
      paint(ctx, e2, capsuleB(22, -4, 7.5, 68, -4, 5.6), k, { sd: 3, ow: 3.5 });
      break;
    }
    case "open": {
      paint(ctx, e2, ellipseB(18, 0, 20, 18), k, { sd: 5 });
      fingers([[30, -12, 56, -20], [34, -4, 62, -6], [34, 5, 60, 8], [30, 13, 52, 22]], 6.4);
      paint(ctx, e2, capsuleB(10, -14, 7.5, 28, -34, 6.5), k, { sd: 3, ow: 3.5 });
      break;
    }
    case "flat": {
      paint(ctx, e2, ellipseB(18, 0, 20, 18), k, { sd: 5 });
      fingers([[30, -12, 62, -12], [34, -4, 66, -4], [34, 4, 64, 4], [30, 12, 56, 12]], 6.2);
      paint(ctx, e2, capsuleB(10, -14, 7.5, 34, -18, 6.5), k, { sd: 3, ow: 3.5 });
      break;
    }
    default: {
      paint(ctx, e2, ellipseB(20, 0, 21, 16), k, { sd: 5 });
      fingers([[32, -7, 46, -2], [34, 0, 49, 7], [31, 7, 43, 14]], 6.4);
      paint(ctx, e2, capsuleB(10, -12, 7, 28, -16, 6.2), k, { sd: 3, ow: 3.5 });
    }
  }
  ctx.restore();
}
var P2 = (rx, ry, v) => [rx + v[0], ry - v[1]];
function drawGroundShadow(ctx, env, sk, rx, ry, strength = 1) {
  const proj = (v) => [rx + v[0] - env.L[0] * v[1] * 0.62, ry + v[2] * 0.3 + v[1] * 0.1];
  const body = new Path2D();
  const cap = (a, b, r) => {
    const A = proj(a), B = proj(b);
    capsuleB(A[0], A[1], r * 0.55, B[0], B[1], r * 0.55)(body, 0, 0, 0);
  };
  const padd = (a, dy) => [a[0], Math.max(0, a[1] + dy), a[2]];
  for (let i = 0; i < 2; i++) {
    cap(sk.hipJ[i], sk.knee[i], 32);
    cap(sk.knee[i], sk.ankle[i], 26);
    cap(sk.ankle[i], padd(sk.ankle[i], 0), 30);
    cap(sk.shoulder[i], sk.elbow[i], 26);
    cap(sk.elbow[i], sk.wrist[i], 22);
  }
  cap(sk.hips, sk.spineTop, 88);
  cap(sk.headC, sk.headC, 90);
  ctx.save();
  ctx.fillStyle = `rgba(6,8,24,${0.3 * strength})`;
  ctx.fill(body);
  for (let i = 0; i < 2; i++) {
    const a = sk.ankle[i];
    const h = Math.max(0, a[1] - DIM.ankleH);
    const k = clamp(1 - h / 110);
    const u = sk.footU[i];
    const cx = rx + a[0] + u[0] * 22, cy = ry + a[2] * 0.3 + 2;
    ctx.fillStyle = `rgba(4,4,16,${0.55 * k * strength})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 50 * (0.6 + 0.4 * k), 12 * (0.6 + 0.4 * k), 0, 0, TAU2);
    ctx.fill();
  }
  ctx.restore();
}
function drawCharacter(ctx, env, sk, vis) {
  const { rx, ry } = vis;
  const Rs = sk.Rs;
  const out = { hand: [[0, 0], [0, 0]], handAng: [0, 0], head: [0, 0], mouth: [0, 0], chin: [0, 0], eyeL: [0, 0] };
  const items = [];
  const fz = Rs[8];
  for (let i = 0; i < 2; i++) {
    const hj = P2(rx, ry, sk.hipJ[i]), kn = P2(rx, ry, sk.knee[i]), an = P2(rx, ry, sk.ankle[i]);
    const z = (sk.hipJ[i][2] + sk.knee[i][2] + sk.ankle[i][2]) / 3;
    items.push({
      z: z - 4,
      draw: () => {
        paint(ctx, env, unionB(capsuleB(hj[0], hj[1], 38, kn[0], kn[1], 31), capsuleB(kn[0], kn[1], 31, an[0], an[1], 23)), COL.pants, { sd: 13 });
        const bend = Math.hypot((hj[0] - kn[0]) * 0 + (kn[0] - an[0]) - (hj[0] - kn[0]), kn[1] - an[1] - (hj[1] - kn[1]));
        if (bend > 40) {
          ctx.strokeStyle = env.sh(COL.pants);
          ctx.lineWidth = 4;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(kn[0], kn[1], 24, 0.2, 1.1 + Math.min(bend / 200, 1));
          ctx.stroke();
        }
        const u = sk.footU[i], n = sk.footN[i], A = sk.ankle[i];
        const at = (du, dn) => P2(rx, ry, add(A, add(scale(u, du), scale(n, dn))));
        const h1 = at(-14, -8), t1 = at(50, -9);
        const s1 = at(-12, -25), s2 = at(52, -25);
        paint(ctx, env, capsuleB(s1[0], s1[1], 8, s2[0], s2[1], 8), COL.sole, { sd: 3, ow: 4 });
        paint(ctx, env, capsuleB(h1[0], h1[1], 21, t1[0], t1[1], 18.5), COL.shoe, { sd: 8 });
        const l1 = at(8, 10), l2 = at(34, 6);
        ctx.strokeStyle = env.sh(COL.shoe);
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        for (let q = 0; q < 2; q++) {
          ctx.beginPath();
          ctx.moveTo(l1[0] + q * (l2[0] - l1[0]) * 0.5, l1[1] + q * (l2[1] - l1[1]) * 0.5 - 4);
          ctx.lineTo(l1[0] + q * (l2[0] - l1[0]) * 0.5 + 9, l1[1] + q * (l2[1] - l1[1]) * 0.5 + 3);
          ctx.stroke();
        }
      }
    });
  }
  const lv = [
    [1.03, 60, 48],
    [0.94, 106, 58],
    [0.74, 104, 64],
    [0.46, 93 + vis.breath * 3, 60],
    [0.14, 93, 60],
    [-0.1, 99, 62]
  ];
  const cen = (k) => P2(rx, ry, add(sk.hips, mapply(Rs, [0, k * DIM.torso, 0])));
  const hw = lv.map((q) => Math.hypot(q[1] * Rs[0], q[2] * Rs[2]));
  const ctr = lv.map((q) => cen(q[0]));
  const rightPts = lv.map((_, i) => [ctr[i][0] + hw[i], ctr[i][1]]);
  const leftPts = lv.map((_, i) => [ctr[i][0] - hw[i], ctr[i][1]]);
  const botC = [ctr[5][0], ctr[5][1] + 12];
  const topC = [ctr[0][0], ctr[0][1] - 10];
  const torsoPts = [...rightPts, botC, ...[...leftPts].reverse(), topC];
  const torsoB = polyB(torsoPts, true);
  items.push({
    z: 0,
    draw: () => {
      paint(ctx, env, torsoB, COL.hoodie, { sd: 22 });
      const S = new Path2D();
      torsoB(S, 0, 0, 0);
      ctx.save();
      ctx.clip(S);
      const hemY0 = ctr[4][1] + 6, hemY1 = ctr[5][1] + 30;
      ctx.fillStyle = env.sh(COL.hoodie);
      ctx.fillRect(Math.min(...leftPts.map((q) => q[0])) - 5, hemY0 + 6, 400, hemY1 - hemY0);
      ctx.restore();
      const fa = clamp((fz - 0.12) / 0.4);
      const lp = (v) => P2(rx, ry, add(sk.hips, mapply(Rs, v)));
      if (fa > 0.01) {
        ctx.save();
        ctx.globalAlpha = fa;
        const pk = [lp([-66, 74, 62]), lp([66, 74, 62]), lp([82, 22, 60]), lp([-82, 22, 60])];
        ctx.strokeStyle = env.sh(COL.hoodie);
        ctx.lineWidth = 5;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(pk[0][0], pk[0][1]);
        for (let i = 1; i < 4; i++) ctx.lineTo(pk[i][0], pk[i][1]);
        ctx.stroke();
        const z0 = lp([0, 212, 62]), z1 = lp([0, 80, 66]);
        ctx.beginPath();
        ctx.moveTo(z0[0], z0[1]);
        ctx.lineTo(z1[0], z1[1]);
        ctx.stroke();
        for (const sx of [-1, 1]) {
          const a = lp([sx * 24, 212, 64]);
          const b = lp([sx * 26, 148, 72]);
          const bx = b[0] + vis.swing[0] * 0.6 * (sx > 0 ? 1 : 0.8), by = b[1] + Math.abs(vis.swing[1]) * 0.3;
          ctx.strokeStyle = env.outline;
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.quadraticCurveTo((a[0] + bx) / 2 + sx * 3, (a[1] + by) / 2, bx, by);
          ctx.stroke();
          ctx.strokeStyle = env.c(COL.cream);
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.quadraticCurveTo((a[0] + bx) / 2 + sx * 3, (a[1] + by) / 2, bx, by);
          ctx.stroke();
          ctx.fillStyle = env.outline;
          ctx.beginPath();
          ctx.arc(bx, by + 4, 6.5, 0, TAU2);
          ctx.fill();
          ctx.fillStyle = env.c(COL.gold);
          ctx.beginPath();
          ctx.arc(bx, by + 4, 3.6, 0, TAU2);
          ctx.fill();
        }
        const c0 = lp([-40, 222, 50]), c1 = lp([40, 222, 50]);
        const cm = lp([0, 146, 74]);
        const mx = cm[0] + vis.swing[0] * 0.9, my = cm[1] + Math.abs(vis.swing[1]) * 0.4;
        ctx.strokeStyle = env.outline;
        ctx.lineWidth = 9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(c0[0], c0[1]);
        ctx.quadraticCurveTo(c0[0] * 0.8 + mx * 0.2, my - 4, mx, my);
        ctx.quadraticCurveTo(c1[0] * 0.8 + mx * 0.2, my - 4, c1[0], c1[1]);
        ctx.stroke();
        ctx.strokeStyle = env.c(COL.gold);
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(c0[0], c0[1]);
        ctx.quadraticCurveTo(c0[0] * 0.8 + mx * 0.2, my - 4, mx, my);
        ctx.quadraticCurveTo(c1[0] * 0.8 + mx * 0.2, my - 4, c1[0], c1[1]);
        ctx.stroke();
        paint(ctx, env, polyB([[mx, my - 4], [mx + 15, my + 14], [mx, my + 32], [mx - 15, my + 14]]), COL.gold, { sd: 5, ow: 3.5 });
        ctx.restore();
      } else if (fz < -0.15) {
        const hp = lp([0, 198, -56]);
        ctx.save();
        ctx.globalAlpha = clamp((-fz - 0.15) / 0.4);
        paint(ctx, env, ellipseB(hp[0], hp[1], 66, 54), COL.hoodie, { sd: 12 });
        ctx.restore();
      }
    }
  });
  for (let i = 0; i < 2; i++) {
    const sh = P2(rx, ry, sk.shoulder[i]), el = P2(rx, ry, sk.elbow[i]), wr = P2(rx, ry, sk.wrist[i]);
    const hd = sk.handDir[i];
    const z = (sk.shoulder[i][2] + sk.elbow[i][2] + sk.wrist[i][2]) / 3;
    const ang = Math.atan2(-hd[1], hd[0]);
    out.hand[i] = [wr[0] + Math.cos(ang) * 26, wr[1] + Math.sin(ang) * 26];
    out.handAng[i] = ang;
    items.push({
      z: z + 2,
      draw: () => {
        paint(ctx, env, unionB(capsuleB(sh[0], sh[1], 33, el[0], el[1], 26), capsuleB(el[0], el[1], 26, wr[0], wr[1], 22)), COL.hoodie, { sd: 11 });
        const cx = wr[0] - Math.cos(ang) * 14, cy = wr[1] - Math.sin(ang) * 14;
        paint(ctx, env, capsuleB(cx, cy, 24, wr[0] + Math.cos(ang) * 2, wr[1] + Math.sin(ang) * 2, 22.5), COL.hoodie, { sd: 6, shadowHex: "#b9741c", ow: 4 });
        const flip = (i === 0 ? 1 : -1) * (Rs[8] >= 0 ? 1 : -1);
        drawHand(ctx, env, wr[0] + Math.cos(ang) * 3, wr[1] + Math.sin(ang) * 3, ang, flip < 0 ? 1 : -1, vis.hands[i]);
      }
    });
  }
  const headScr = P2(rx, ry, sk.headC);
  items.push({
    z: Math.max(sk.headC[2] + 45, 30),
    draw: () => {
      const nb = P2(rx, ry, sk.neckBase), pv = P2(rx, ry, sk.pivot);
      const col = P2(rx, ry, add(sk.hips, mapply(Rs, [0, 232, -4])));
      const cw = Math.hypot(74 * Rs[0], 46 * Rs[2]);
      const front = fz > 0;
      if (front) {
        paint(ctx, env, ellipseB(col[0], col[1] - 8, cw, 30), COL.hoodie, { sd: 7, shadowHex: "#b9741c" });
        paint(ctx, env, capsuleB(nb[0], nb[1] + 4, 30, pv[0], pv[1], 27), COL.skin, { sd: 10 });
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(col[0], col[1] + 2, cw * 0.98, 24, 0, 0.12, Math.PI - 0.12);
        ctx.strokeStyle = env.outline;
        ctx.lineWidth = 24;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.strokeStyle = env.c(COL.hoodie);
        ctx.lineWidth = 15;
        ctx.stroke();
        ctx.restore();
      } else {
        paint(ctx, env, capsuleB(nb[0], nb[1] + 4, 30, pv[0], pv[1], 27), COL.skin, { sd: 10 });
        paint(ctx, env, ellipseB(col[0], col[1] - 4, cw * 1.05, 36), COL.hoodie, { sd: 8 });
      }
      const info = drawHead(ctx, env, sk, vis, headScr[0], headScr[1]);
      out.head = headScr;
      out.mouth = info.mouth;
      out.chin = info.chin;
      out.eyeL = info.eye;
    }
  });
  items.sort((a, b) => a.z - b.z);
  for (const it of items) it.draw();
  return out;
}

// src/ep/world.ts
var REF_X = 600;
var FLOOR_Y = 1480;
var GROUND_Y = 1560;
var WIN = { x: 330, y: 300, w: 540, h: 850 };
var DESK = { x: 1360, top: 1190, w: 540 };
var DOOR = { x: 2080, w: 220, top: 480, hinge: 2300 };
var CHAIR = { x: 1150 };
function pal(m) {
  const P = (a, b) => mixC(a, b, m);
  return {
    wall: P("#4c5d8f", "#4b2d80"),
    wallB: P("#475789", "#442872"),
    wallDk: P("#33426e", "#2d1957"),
    ceil: P("#2b3558", "#25134a"),
    floor: P("#5e4c68", "#3c2459"),
    floorLine: P("#4a3b57", "#2c1a47"),
    base: P("#d8d2e8", "#a98ae0"),
    wood: P("#8c6b58", "#7a4d86"),
    woodDk: P("#6b4f44", "#573a6a"),
    curtain: P("#b4546a", "#d63fa4"),
    curtainDk: P("#8f3f56", "#a22a80"),
    chair: P("#2f7d8c", "#2aa8c4"),
    rug: P("#8d4a62", "#c2318f"),
    rugB: P("#e0c9a3", "#5be3ff"),
    sky1: P("#0e1433", "#1a0d3f"),
    sky2: P("#1a2150", "#40166b"),
    sky3: P("#2a3470", "#7a2a8a"),
    bldF: P("#161d40", "#25104d"),
    bldN: P("#1f284f", "#331465"),
    bldN2: P("#252f5c", "#3e1a78"),
    road: P("#1b2038", "#1c0f3a"),
    walk: P("#2d3558", "#3a1e63"),
    frame: P("#d6d2e6", "#c9b4f0"),
    win: P("#ffe9a8", "#ff9bd9"),
    lamp: P("#ffd98a", "#ffd98a"),
    hall: P("#ffcf8a", "#ffb3e0")
  };
}
function layerCam(ctx, ws, pf, yf = 1) {
  const c = ws.cam;
  const cx = REF_X + (c.cx - REF_X) * pf;
  const cy = 960 + (c.cy - 960) * yf;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(ws.S * (540 + c.sx), ws.S * (960 + c.sy));
  ctx.rotate(c.roll);
  ctx.scale(ws.S * c.zoom, ws.S * c.zoom);
  ctx.translate(-cx, -cy);
}
var rect = (x, y, w, h) => polyB([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
var TAU3 = Math.PI * 2;
function drawBack(ctx, ws) {
  const P = pal(ws.m);
  const env = makeEnv({ ow: 4, rimW: 4 });
  const t = ws.t;
  layerCam(ctx, ws, 1);
  ctx.fillStyle = P.wall;
  ctx.fillRect(-600, -400, 3800, 1900);
  ctx.fillStyle = P.wallB;
  for (let x = -600; x < 3200; x += 120) ctx.fillRect(x, -400, 60, 1900);
  ctx.fillStyle = P.ceil;
  ctx.fillRect(-600, -400, 3800, 400);
  ctx.fillStyle = P.wallDk;
  ctx.fillRect(-600, 0, 3800, 26);
  ctx.fillStyle = P.wallDk;
  ctx.fillRect(-600, 1290, 3800, 190);
  ctx.fillStyle = P.base;
  ctx.fillRect(-600, 1440, 3800, 40);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(-600, 1474, 3800, 6);
  drawOutside(ctx, ws, P);
  drawWindowFrame(ctx, ws, P, env);
  drawCurtains(ctx, ws, P, env);
  drawClock(ctx, ws, P, env);
  drawFrames(ctx, ws, P, env);
  drawShelf(ctx, ws, P, env);
  drawFan(ctx, ws, P, env);
  drawDoor(ctx, ws, P, env);
  drawFloor(ctx, ws, P);
  drawChair(ctx, P, env);
  if (ws.cat.pose !== "peek" && ws.cat.pose !== "hidden") drawCat(ctx, ws, env);
  drawDesk(ctx, ws, P, env);
}
function drawOutside(ctx, ws, P) {
  const t = ws.t, { x, y, w, h } = WIN;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const par = (ws.cam.cx - REF_X) * 0.1;
  ctx.fillStyle = P.sky1;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = P.sky2;
  ctx.fillRect(x, y + 230, w, h);
  ctx.fillStyle = P.sky3;
  ctx.fillRect(x, y + 400, w, h);
  ctx.fillStyle = "rgba(230,236,255,0.14)";
  ctx.beginPath();
  ctx.arc(x + 400 - par * 0.2, y + 120, 78, 0, TAU3);
  ctx.fill();
  ctx.fillStyle = ws.m > 0.5 ? "#ffd1f0" : "#e9edff";
  ctx.beginPath();
  ctx.arc(x + 400 - par * 0.2, y + 120, 48, 0, TAU3);
  ctx.fill();
  ctx.fillStyle = "rgba(120,130,170,0.35)";
  for (const [cx, cy, r] of [[-12, -8, 9], [10, 12, 7], [14, -14, 5]]) {
    ctx.beginPath();
    ctx.arc(x + 400 - par * 0.2 + cx, y + 120 + cy, r, 0, TAU3);
    ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    const cx = x + ((i * 260 - t * (12 + i * 5)) % 900 + 900) % 900 - 160 - par * 0.3;
    const cy = y + 70 + i * 46;
    ctx.fillStyle = i % 2 ? "rgba(40,50,95,0.85)" : "rgba(54,66,120,0.8)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120, 26, 0, 0, TAU3);
    ctx.ellipse(cx + 60, cy - 18, 70, 28, 0, 0, TAU3);
    ctx.ellipse(cx - 56, cy - 10, 60, 22, 0, 0, TAU3);
    ctx.fill();
  }
  {
    const px = x + t * 22 % 800 - 100;
    ctx.fillStyle = Math.floor(t * 2) % 2 ? "#ff5a5a" : "#fff";
    ctx.fillRect(px, y + 200, 5, 4);
  }
  for (let i = 0; i < 9; i++) {
    const bx = x - 40 + i * 74 - par * 0.5, bh = 190 + hash(i * 3.1) * 170;
    ctx.fillStyle = P.bldF;
    ctx.fillRect(bx, y + 560 - bh + 130, 66, bh + 200);
    for (let wy = 0; wy < 7; wy++) for (let wx = 0; wx < 3; wx++) {
      const on = hash(i * 17 + wy * 3 + wx + Math.floor(t * 0.12 + i)) > 0.58;
      if (on) {
        ctx.fillStyle = hash(i + wy) > 0.5 ? P.win : "#9fd2ff";
        ctx.fillRect(bx + 8 + wx * 19, y + 560 - bh + 150 + wy * 26, 9, 12);
      }
    }
  }
  {
    const nx = x + 120 - par * 0.9, ny = y + 360;
    const flick = ws.m > 0.5 ? 0.55 + 0.45 * ws.beatPulse : hash(Math.floor(t * 12)) > 0.15 ? 1 : 0.25;
    ctx.fillStyle = "#10142e";
    ctx.fillRect(nx - 8, ny - 8, 120, 74);
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = flick;
    ctx.fillStyle = ws.m > 0.5 ? "#41f0ff" : "#ff6aa8";
    ctx.font = '700 54px "Hind Siliguri", sans-serif';
    ctx.textBaseline = "middle";
    ctx.fillText("\u099A\u09BE \u2615", nx + 6, ny + 28);
    ctx.fillStyle = (ws.m > 0.5 ? "#41f0ff" : "#ff6aa8").replace("#", "#") + "33";
    ctx.fillRect(nx - 30, ny - 30, 170, 120);
    ctx.restore();
  }
  for (let i = 0; i < 4; i++) {
    const bx = x - 30 + i * 150 - par * 1.4, bh = 250 + hash(i * 7.7) * 90;
    ctx.fillStyle = i % 2 ? P.bldN : P.bldN2;
    ctx.fillRect(bx, y + 700 - bh, 140, bh + 140);
    for (let wy = 0; wy < 3; wy++) for (let wx = 0; wx < 2; wx++) {
      const on = hash(i * 9 + wy * 5 + wx + Math.floor(t * 0.2)) > 0.4;
      ctx.fillStyle = on ? P.win : "rgba(10,14,36,0.7)";
      ctx.fillRect(bx + 22 + wx * 56, y + 700 - bh + 28 + wy * 56, 34, 36);
    }
    ctx.fillStyle = ["#d24c58", "#3fb09d", "#e0a53a", "#6f6fe0"][i];
    ctx.beginPath();
    ctx.moveTo(bx + 6, y + 690);
    ctx.lineTo(bx + 134, y + 690);
    ctx.lineTo(bx + 144, y + 722);
    ctx.lineTo(bx - 4, y + 722);
    ctx.fill();
    ctx.fillStyle = P.win;
    ctx.fillRect(bx + 20, y + 726, 100, 44);
  }
  {
    const lx = x + 470 - par * 1.6;
    const fl = ws.power > 0.5 ? 1 : hash(Math.floor(t * 20)) > 0.5 ? 1 : 0.3;
    ctx.fillStyle = "#0f1330";
    ctx.fillRect(lx, y + 520, 8, 330);
    ctx.fillRect(lx - 30, y + 520, 38, 7);
    ctx.fillStyle = `rgba(255,222,150,${0.28 * fl})`;
    ctx.beginPath();
    ctx.moveTo(lx - 28, y + 528);
    ctx.lineTo(lx - 120, y + 860);
    ctx.lineTo(lx + 60, y + 860);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(255,236,190,${fl})`;
    ctx.beginPath();
    ctx.ellipse(lx - 28, y + 530, 14, 7, 0, 0, TAU3);
    ctx.fill();
  }
  ctx.fillStyle = P.walk;
  ctx.fillRect(x, y + 770, w, 40);
  ctx.fillStyle = P.road;
  ctx.fillRect(x, y + 810, w, h);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 8; i++) ctx.fillRect(x + (i * 90 + t * 60) % 720 - 100, y + 835, 46, 5);
  ctx.fillStyle = "rgba(255,224,160,0.12)";
  for (let i = 0; i < 4; i++) ctx.fillRect(x + 20 + i * 140 - par * 1.4, y + 812, 90, 38);
  for (let i = 0; i < 3; i++) {
    const dir = i % 2 ? -1 : 1;
    const sp = (28 + i * 10) * (1 - ws.react);
    const px = x + ((i * 190 + dir * t * sp) % 760 + 760) % 760 - 110 - par;
    walker(ctx, px, y + 790, dir, t * (1 - ws.react * 0.9) * (2.4 + i * 0.3) + i, ws.react, ["#e5586b", "#58b59c", "#e8b13e"][i], ["#3b3f70", "#2c2a4a", "#4a3a66"][i]);
  }
  {
    const rx = x + ((t * 70 + 200) % 1e3 + 1e3) % 1e3 - 250;
    rickshaw(ctx, rx, y + 828, t, P);
  }
  for (let i = 0; i < 2; i++) {
    const dir = i ? -1 : 1, sp = 150 + i * 60;
    const period = 1500 + i * 400;
    const cx = x + (dir > 0 ? (t * sp + i * 700) % period - 250 : w + 250 - (t * sp + i * 600) % period);
    car(ctx, cx, y + 880 + i * 20, dir, t * sp, ["#d83a4a", "#3a6fd8"][i], ws.m);
  }
  ctx.strokeStyle = "rgba(190,215,255,0.5)";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  const wind = ws.windX;
  ctx.beginPath();
  for (let i = 0; i < 120; i++) {
    const sp = 760 + hash(i) * 380;
    const yy = ((hash(i * 1.7) * h + t * sp) % (h + 80) + h + 80) % (h + 80) - 40;
    const xx = x + ((hash(i * 3.3) * (w + 200) + t * wind * 0.5 * (sp / 900)) % (w + 200) + (w + 200)) % (w + 200) - 100;
    ctx.moveTo(xx, y + yy);
    ctx.lineTo(xx + wind * 0.05, y + yy + 30);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(200,225,255,0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const ph = (t * 1.6 + hash(i) * 3) % 1;
    const sx = x + 20 + hash(i * 5.5) * (w - 40), sy = y + 830 + hash(i * 2.2) * 120;
    ctx.globalAlpha = 1 - ph;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 4 + ph * 16, (4 + ph * 16) * 0.32, 0, 0, TAU3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (ws.flash > 0.01) {
    ctx.fillStyle = `rgba(235,240,255,${0.85 * ws.flash})`;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}
function walker(ctx, x, y, dir, ph, react, coat, pants) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const s = Math.sin(ph * 4);
  ctx.strokeStyle = pants;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(s * 10, -2);
  ctx.moveTo(0, -34);
  ctx.lineTo(-s * 10, -2);
  ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.roundRect(-9, -72, 18, 42, 6);
  ctx.fill();
  ctx.fillStyle = "#c98558";
  ctx.beginPath();
  ctx.arc(0, -82 - react * 2, 9, 0, TAU3);
  ctx.fill();
  ctx.save();
  ctx.translate(0, -92);
  ctx.rotate(-react * 0.7);
  ctx.fillStyle = ["#2b2f66", "#7a2a4f", "#2a5a4f"][Math.floor(Math.abs(x) % 3)];
  ctx.beginPath();
  ctx.arc(0, 0, 32, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 26);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}
function car(ctx, x, y, dir, dist, col, m) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  for (let k = 0; k < 3; k++) {
    ctx.fillStyle = `rgba(255,240,190,${0.1 - k * 0.025})`;
    ctx.beginPath();
    ctx.moveTo(68, -22);
    ctx.lineTo(220 - k * 40, -48 + k * 6);
    ctx.lineTo(220 - k * 40, 4 - k * 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(-70, -52, 140, 36, 12);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-40, -78, 84, 34, 14);
  ctx.fill();
  ctx.fillStyle = m > 0.5 ? "#f3a8ff" : "#aac8ff";
  ctx.fillRect(-32, -72, 32, 24);
  ctx.fillRect(4, -72, 32, 24);
  ctx.fillStyle = "#fff6c8";
  ctx.fillRect(62, -44, 10, 10);
  ctx.fillStyle = "#ff3a3a";
  ctx.fillRect(-72, -44, 6, 10);
  for (const wx of [-40, 40]) {
    ctx.save();
    ctx.translate(wx, -14);
    ctx.fillStyle = "#0c0e1c";
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, TAU3);
    ctx.fill();
    ctx.rotate(dist / 17);
    ctx.strokeStyle = "#a0a6c0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
function rickshaw(ctx, x, y, t, P) {
  void P;
  ctx.save();
  ctx.translate(x, y);
  const spin = t * 70 / 22;
  ctx.fillStyle = "#ffcf33";
  ctx.beginPath();
  ctx.roundRect(-60, -66, 70, 34, 10);
  ctx.fill();
  ctx.fillStyle = "#e04a4a";
  ctx.beginPath();
  ctx.arc(-25, -66, 38, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(10, -32);
  ctx.lineTo(44, -32);
  ctx.lineTo(60, -12);
  ctx.stroke();
  ctx.fillStyle = "#6a8f4a";
  ctx.beginPath();
  ctx.roundRect(36, -68, 14, 32, 5);
  ctx.fill();
  ctx.fillStyle = "#b87a52";
  ctx.beginPath();
  ctx.arc(43, -76, 8, 0, TAU3);
  ctx.fill();
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 5;
  const pa = t * 6;
  ctx.beginPath();
  ctx.moveTo(43, -38);
  ctx.lineTo(54 + Math.cos(pa) * 8, -14 + Math.sin(pa) * 8);
  ctx.moveTo(43, -38);
  ctx.lineTo(54 - Math.cos(pa) * 8, -14 - Math.sin(pa) * 8);
  ctx.stroke();
  for (const wx of [-36, 56]) {
    ctx.save();
    ctx.translate(wx, -20);
    ctx.fillStyle = "#0c0e1c";
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, TAU3);
    ctx.fill();
    ctx.rotate(spin);
    ctx.strokeStyle = "#c9ccd8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(k * 0.785) * 17, Math.sin(k * 0.785) * 17);
      ctx.moveTo(0, 0);
      ctx.lineTo(-Math.cos(k * 0.785) * 17, -Math.sin(k * 0.785) * 17);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
function drawWindowFrame(ctx, ws, P, env) {
  const { x, y, w, h } = WIN, t = ws.t;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.beginPath();
  ctx.moveTo(x + 60, y);
  ctx.lineTo(x + 160, y);
  ctx.lineTo(x + 20, y + h);
  ctx.lineTo(x - 80, y + h);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 200, y);
  ctx.lineTo(x + 240, y);
  ctx.lineTo(x + 100, y + h);
  ctx.lineTo(x + 60, y + h);
  ctx.fill();
  for (let i = 0; i < 16; i++) {
    const sp = 22 + hash(i) * 50;
    const yy = (hash(i * 4.4) * (h + 200) + t * sp) % (h + 200) - 100;
    const xx = x + 24 + hash(i * 7.1) * (w - 48) + Math.sin(yy * 0.03 + i) * 3;
    ctx.strokeStyle = "rgba(205,228,255,0.35)";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(xx, y + yy - 38 - hash(i) * 40);
    ctx.lineTo(xx, y + yy);
    ctx.stroke();
    ctx.fillStyle = "rgba(225,240,255,0.7)";
    ctx.beginPath();
    ctx.ellipse(xx, y + yy + 3, 4.5, 6.5, 0, 0, TAU3);
    ctx.fill();
  }
  ctx.restore();
  paint(ctx, env, unionB(rect(x - 26, y - 26, w + 52, 26), rect(x - 26, y + h, w + 52, 26), rect(x - 26, y, 26, h), rect(x + w, y, 26, h)), P.frame, { sd: 8, ow: 5 });
  ctx.fillStyle = P.frame;
  ctx.strokeStyle = env.outline;
  ctx.lineWidth = 4;
  ctx.fillRect(x + w / 2 - 8, y, 16, h);
  ctx.strokeRect(x + w / 2 - 8, y, 16, h);
  ctx.fillRect(x, y + 340, w, 14);
  ctx.strokeRect(x, y + 340, w, 14);
  paint(ctx, env, rect(x - 56, y + h + 20, w + 112, 30), P.frame, { sd: 8, ow: 5 });
  const sw = Math.sin(t * 1.4) * 4 * (0.5 + ws.gust) + ws.gust * 6;
  paint(ctx, env, polyB([[x + 30, y + h + 20], [x + 90, y + h + 20], [x + 80, y + h - 36], [x + 40, y + h - 36]]), "#c9694a", { sd: 8, ow: 4 });
  for (let i = 0; i < 5; i++) {
    const a = -1.2 + i * 0.6;
    paint(ctx, env, capsuleB(x + 60, y + h - 36, 8, x + 60 + Math.sin(a) * 70 + sw * (0.5 + i * 0.2), y + h - 36 - Math.cos(a) * 70, 3), "#3fa56a", { sd: 4, ow: 3.5 });
  }
}
function drawCurtains(ctx, ws, P, env) {
  const t = ws.t;
  ctx.fillStyle = P.woodDk;
  ctx.fillRect(WIN.x - 90, 262, WIN.w + 180, 12);
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? WIN.x - 70 : WIN.x + WIN.w + 70;
    const flow = Math.sin(t * 1.1 + side) * 10 * (0.45 + ws.gust * 1.2) + vnoise(t * 0.8 + side * 9) * 6 * ws.gust;
    const bill = ws.gust * 40 * -side;
    const wdt = 120;
    const top = 274, bot = 1260;
    const dir = side < 0 ? 1 : -1;
    const pts = [[x0 - dir * wdt / 2 + dir * 0, top], [x0 + dir * wdt / 2, top]];
    pts.push([x0 + dir * wdt / 2 + flow * 0.4 + bill * 0.6, 760], [x0 + dir * (wdt / 2 + 10) + flow + bill, bot], [x0 - dir * wdt / 2 + flow * 1.2 + bill, bot - 16 + Math.sin(t * 2 + side) * 6], [x0 - dir * wdt / 2 + flow * 0.4 + bill * 0.6, 760]);
    paint(ctx, env, polyB(pts, true), P.curtain, { sd: 16, ow: 4.5 });
    ctx.strokeStyle = P.curtainDk;
    ctx.lineWidth = 5;
    for (let k = 1; k < 4; k++) {
      const f = k / 4;
      ctx.beginPath();
      ctx.moveTo(x0 - wdt / 2 + dir * wdt * f, top + 10);
      ctx.quadraticCurveTo(x0 - wdt / 2 + dir * wdt * f + flow * 0.4, 760, x0 - wdt / 2 + dir * wdt * f + flow + bill, bot - 12);
      ctx.stroke();
    }
  }
}
function drawClock(ctx, ws, P, env) {
  const cx = 1030, cy = 430, t = ws.t;
  paint(ctx, env, ellipseB(cx, cy, 74, 74), P.wood, { sd: 8, ow: 5 });
  ctx.fillStyle = "#f2eee4";
  ctx.beginPath();
  ctx.arc(cx, cy, 60, 0, TAU3);
  ctx.fill();
  ctx.fillStyle = "#1b1830";
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.fillRect(cx + Math.sin(a) * 50 - 2, cy - Math.cos(a) * 50 - 2, 4, 4);
  }
  const hand = (a, l, wd, col) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = wd;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l);
    ctx.stroke();
  };
  hand(t / 3600 * TAU3 + 1, 30, 6, "#1b1830");
  hand(t / 60 * TAU3 + 2.2, 44, 4.5, "#1b1830");
  const fr = t - Math.floor(t);
  hand((Math.floor(t) + easeBack(fr / 0.18)) / 60 * TAU3, 52, 2.5, "#d8392f");
  ctx.fillStyle = "#d8392f";
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, TAU3);
  ctx.fill();
}
function drawFrames(ctx, ws, P, env) {
  const defs = [{ x: 1180, y: 600, w: 110, h: 140, k: 1 }, { x: 1330, y: 680, w: 150, h: 110, k: 0.8 }, { x: 120, y: 640, w: 120, h: 170, k: 0.9 }];
  defs.forEach((d, i) => {
    ctx.save();
    ctx.translate(d.x + d.w / 2, d.y - 20);
    ctx.rotate(ws.frameSwing * d.k * (i % 2 ? -1 : 1) * Math.PI / 180);
    ctx.strokeStyle = "#222";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-d.w / 2 + 12, 20);
    ctx.lineTo(0, -4);
    ctx.lineTo(d.w / 2 - 12, 20);
    ctx.stroke();
    ctx.translate(-d.w / 2, 20);
    paint(ctx, env, rect(0, 0, d.w, d.h), P.wood, { sd: 6, ow: 4.5 });
    ctx.fillStyle = ["#e9d6a6", "#bcd5e8", "#e8b9c9"][i];
    ctx.fillRect(10, 10, d.w - 20, d.h - 20);
    ctx.fillStyle = ["#7aa25c", "#5c7fa2", "#a2525c"][i];
    ctx.beginPath();
    ctx.moveTo(10, d.h - 10);
    ctx.lineTo(d.w * 0.4, d.h * 0.45);
    ctx.lineTo(d.w * 0.7, d.h - 10);
    ctx.fill();
    ctx.fillStyle = "#ffd34d";
    ctx.beginPath();
    ctx.arc(d.w * 0.72, d.h * 0.3, 10, 0, TAU3);
    ctx.fill();
    ctx.restore();
  });
}
function drawShelf(ctx, ws, P, env) {
  paint(ctx, env, rect(30, 900, 250, 22), P.wood, { sd: 6, ow: 4.5 });
  const cols = ["#d24c58", "#e0a53a", "#4aa3c7", "#7a58c9", "#58b59c", "#c95a8e"];
  let bx = 46;
  for (let i = 0; i < 6; i++) {
    const bh = 90 + hash(i * 2) * 40;
    const lean = i === 5 ? 0.18 : 0;
    ctx.save();
    ctx.translate(bx + 14, 900);
    ctx.rotate(lean);
    paint(ctx, env, rect(-14, -bh, 28, bh), cols[i], { sd: 6, ow: 3.5 });
    ctx.restore();
    bx += 32;
  }
  const sw = Math.sin(ws.t * 1.2) * 6 + ws.gust * 8;
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(250, 40);
  ctx.lineTo(250 + sw * 0.2, 250);
  ctx.stroke();
  paint(ctx, env, polyB([[222 + sw * 0.2, 250], [278 + sw * 0.2, 250], [268 + sw * 0.2, 300], [232 + sw * 0.2, 300]]), "#c9694a", { sd: 6, ow: 3.5 });
  for (let i = 0; i < 5; i++) paint(ctx, env, capsuleB(250 + sw * 0.2, 250, 6, 250 + sw + (i - 2) * 28, 340 + Math.abs(i - 2) * -10 + Math.sin(ws.t * 2 + i) * 4, 3), "#3fa56a", { sd: 3, ow: 3 });
}
function drawFan(ctx, ws, P, env) {
  const cx = 600, cy = 168, a = ws.fanAngle;
  const wob = Math.sin(ws.t * 3.1) * 1.4 * clamp(ws.fanSpeed / 9);
  ctx.save();
  ctx.translate(cx + wob, 0);
  ctx.fillStyle = "#222";
  ctx.fillRect(-5, 0, 10, cy - 20);
  ctx.translate(0, cy);
  const fast = clamp((ws.fanSpeed - 4) / 8);
  if (fast > 0.05) {
    ctx.fillStyle = `rgba(190,200,230,${0.16 * fast})`;
    ctx.beginPath();
    ctx.ellipse(0, 6, 250, 20, 0, 0, TAU3);
    ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    const ang = a + i * TAU3 / 4;
    const dx = Math.cos(ang), depth = Math.sin(ang);
    const L = 250 * dx;
    ctx.save();
    ctx.translate(0, 6 + depth * 6);
    ctx.fillStyle = depth > 0 ? P.wood : P.woodDk;
    ctx.strokeStyle = env.outline;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 1 - fast * 0.55;
    ctx.beginPath();
    ctx.roundRect(Math.min(0, L), -7 - Math.abs(depth) * 3, Math.abs(L), 14 + Math.abs(depth) * 6, 7);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  paint(ctx, env, ellipseB(0, 0, 46, 26), "#3a3f58", { sd: 6, ow: 4.5 });
  ctx.fillStyle = ws.power > 0.5 ? "#fff2c0" : "#6a6a50";
  ctx.beginPath();
  ctx.ellipse(0, 26, 24, 9, 0, 0, TAU3);
  ctx.fill();
  ctx.restore();
}
function drawDoor(ctx, ws, P, env) {
  const { x, w, top, hinge } = DOOR;
  const h = FLOOR_Y - top;
  paint(ctx, env, unionB(rect(x - 22, top - 22, w + 44, 22), rect(x - 22, top, 22, h), rect(x + w, top, 22, h)), P.base, { sd: 8, ow: 5 });
  const ang = clamp(ws.doorAngle, 0, 80) * (Math.PI / 180);
  const open = ang > 0.01;
  ctx.fillStyle = open ? P.hall : P.wallDk;
  ctx.fillRect(x, top, w, h);
  if (open) {
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(x + 20, top + 140, 80, h - 140);
  }
  const fe = hinge - (w - 0) * Math.cos(ang) - 0;
  const sc = 1 + 0.07 * Math.sin(ang);
  const leaf = polyB([[hinge - w, top - 0], [fe, top - h * 0 * sc + (1 - sc) * h * 0], [fe, FLOOR_Y], [hinge - w + w, FLOOR_Y]]);
  void leaf;
  const lx = Math.max(x, hinge - w * Math.cos(ang) - 0);
  const pts = [[hinge - 0, top], [lx, top - h * (sc - 1) * 0.5], [lx, FLOOR_Y + h * (sc - 1) * 0.5], [hinge - 0, FLOOR_Y]];
  const lf = polyB(pts.map((p) => [p[0] - (hinge - (x + w)), p[1]]));
  paint(ctx, env, lf, "#8b5a3c", { sd: 16, ow: 5 });
  const lw = x + w - (lx - (hinge - (x + w)));
  ctx.strokeStyle = "#5a3a28";
  ctx.lineWidth = 5;
  const ox = lx - (hinge - (x + w));
  ctx.strokeRect(ox + lw * 0.12, top + 50, lw * 0.76, 250);
  ctx.strokeRect(ox + lw * 0.12, top + 340, lw * 0.76, 360);
  ctx.fillStyle = "#e0c060";
  ctx.beginPath();
  ctx.arc(ox + lw * 0.14, top + h * 0.55, 9, 0, TAU3);
  ctx.fill();
  if (open) {
    ctx.fillStyle = `rgba(255,205,140,${0.28 * Math.min(1, ang * 5)})`;
    ctx.beginPath();
    ctx.moveTo(x + 10, FLOOR_Y);
    ctx.lineTo(ox + 8, FLOOR_Y);
    ctx.lineTo(ox - 260, FLOOR_Y + 440);
    ctx.lineTo(x - 330, FLOOR_Y + 440);
    ctx.closePath();
    ctx.fill();
  }
}
function drawFloor(ctx, ws, P) {
  ctx.fillStyle = P.floor;
  ctx.fillRect(-600, FLOOR_Y, 3800, 700);
  ctx.strokeStyle = P.floorLine;
  ctx.lineWidth = 4;
  const ys = [1480, 1520, 1570, 1632, 1706, 1796, 1906, 2040];
  for (let i = 0; i < ys.length; i++) {
    ctx.beginPath();
    ctx.moveTo(-600, ys[i]);
    ctx.lineTo(3200, ys[i]);
    ctx.stroke();
    if (i < ys.length - 1) for (let x = -600; x < 3200; x += 260 + i * 30) {
      const off = i % 2 * 130 + i * 20;
      ctx.beginPath();
      ctx.moveTo(x + off, ys[i]);
      ctx.lineTo(x + off, ys[i + 1]);
      ctx.stroke();
    }
  }
  const rug = (cx, cy, w, h) => {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(cx + 6, cy + 10, w / 2, h / 2, 0, 0, TAU3);
    ctx.fill();
    ctx.fillStyle = P.rug;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, TAU3);
    ctx.fill();
    ctx.fillStyle = P.rugB;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2 - 22, h / 2 - 9, 0, 0, TAU3);
    ctx.fill();
    ctx.fillStyle = P.rug;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2 - 54, h / 2 - 22, 0, 0, TAU3);
    ctx.fill();
  };
  rug(600, 1590, 760, 150);
  rug(1500, 1585, 560, 120);
  const k = 0.16 * (1 - ws.m * 0.3);
  ctx.fillStyle = ws.m > 0.5 ? `rgba(255,120,220,${0.13 + 0.1 * ws.beatPulse})` : `rgba(170,200,255,${k})`;
  for (const [a, b] of [[360, 560], [610, 840]]) {
    ctx.beginPath();
    ctx.moveTo(a, FLOOR_Y);
    ctx.lineTo(b, FLOOR_Y);
    ctx.lineTo(b + 520 + (ws.cam.cx - 600) * 0, 1900);
    ctx.lineTo(a + 520, 1900);
    ctx.closePath();
    ctx.fill();
  }
}
function drawChair(ctx, P, env) {
  const x = CHAIR.x;
  paint(ctx, env, unionB(rect(x - 130, 1330, 260, 22), capsuleB(x - 100, 1352, 10, x - 112, 1478, 7), capsuleB(x + 100, 1352, 10, x + 112, 1478, 7)), P.woodDk, { sd: 6, ow: 4.5 });
  paint(ctx, env, polyB([[x - 125, 1130], [x + 125, 1130], [x + 140, 1330], [x - 140, 1330]], true), P.chair, { sd: 24, ow: 5 });
  paint(ctx, env, polyB([[x - 150, 1290], [x + 150, 1290], [x + 160, 1352], [x - 160, 1352]], true), P.chair, { sd: 16, ow: 5 });
  ctx.strokeStyle = mixC(P.chair, "#000000", 0.3);
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 60, 1160);
    ctx.lineTo(x + i * 66, 1290);
    ctx.stroke();
  }
}
function drawDesk(ctx, ws, P, env) {
  const { x, top, w } = DESK;
  const t = ws.t;
  ctx.fillStyle = "#0b0a18";
  ctx.fillRect(x + 30, top + 32, w - 60, FLOOR_Y - top - 34);
  if (ws.cat.pose === "peek") drawCat(ctx, ws, env);
  paint(ctx, env, rect(x + 6, top + 32, 30, FLOOR_Y - top - 32), P.wood, { sd: 6, ow: 4.5 });
  paint(ctx, env, rect(x + w - 190, top + 32, 190, FLOOR_Y - top - 32), P.wood, { sd: 6, ow: 4.5 });
  for (let i = 0; i < 3; i++) {
    paint(ctx, env, rect(x + w - 178, top + 48 + i * 82, 166, 70), P.woodDk, { sd: 5, ow: 3.5 });
    ctx.fillStyle = "#e0c060";
    ctx.fillRect(x + w - 108, top + 76 + i * 82, 26, 7);
  }
  paint(ctx, env, rect(x - 20, top, w + 40, 34), P.wood, { sd: 8, ow: 5 });
  const lx = x + 330, ly = top;
  paint(ctx, env, polyB([[lx, ly - 4], [lx + 150, ly - 4], [lx + 156, ly], [lx - 6, ly]]), "#8a90a8", { sd: 3, ow: 4 });
  paint(ctx, env, polyB([[lx + 10, ly - 4], [lx + 140, ly - 4], [lx + 150, ly - 122], [lx + 4, ly - 122]]), "#262b40", { sd: 6, ow: 4.5 });
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(lx + 18, ly - 12);
  ctx.lineTo(lx + 134, ly - 12);
  ctx.lineTo(lx + 142, ly - 112);
  ctx.lineTo(lx + 14, ly - 112);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = ws.m > 0.5 ? "#5a2a9a" : "#2a4a7a";
  ctx.fillRect(lx, ly - 120, 160, 120);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = `rgba(200,230,255,${0.35 + 0.3 * hash(i + Math.floor(t * 3 + i))})`;
    ctx.fillRect(lx + 22, ly - 104 + i * 15 - t * 20 % 15, 30 + hash(i * 3 + Math.floor(t)) * 70, 7);
  }
  ctx.restore();
  const lampX = x + w - 60;
  ctx.save();
  ctx.translate(lampX, top);
  paint(ctx, env, rect(-26, -10, 52, 12), "#2a2f46", { sd: 4, ow: 4 });
  ctx.rotate(ws.lampSwing * Math.PI / 180);
  ctx.strokeStyle = env.outline;
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(-10, -150);
  ctx.lineTo(-70, -230);
  ctx.stroke();
  ctx.strokeStyle = "#8a90a8";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(-10, -150);
  ctx.lineTo(-70, -230);
  ctx.stroke();
  ctx.translate(-70, -230);
  ctx.rotate(0.5);
  paint(ctx, env, polyB([[-26, 0], [26, 0], [44, 46], [-44, 46]]), "#e0a53a", { sd: 8, ow: 4.5 });
  const lf = ws.power > 0.5 ? 1 : 0.4 + 0.6 * hash(Math.floor(t * 18));
  ctx.fillStyle = `rgba(255,224,150,${0.95 * lf})`;
  ctx.beginPath();
  ctx.ellipse(0, 48, 34, 8, 0, 0, TAU3);
  ctx.fill();
  for (let k = 0; k < 3; k++) {
    ctx.fillStyle = `rgba(255,214,130,${(0.1 - k * 0.025) * lf})`;
    ctx.beginPath();
    ctx.moveTo(-34 + k * 4, 50);
    ctx.lineTo(34 - k * 4, 50);
    ctx.lineTo(180 - k * 30, 330 + k * 20);
    ctx.lineTo(-170 + k * 30, 330 + k * 20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  paint(ctx, env, polyB([[x + 540 - 160, top], [x + 540 - 124, top], [x + 540 - 128, top - 44], [x + 540 - 156, top - 44]]), "#4aa3c7", { sd: 5, ow: 3.5 });
  ctx.strokeStyle = "#d24c58";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 392, top - 40);
  ctx.lineTo(x + 386, top - 80);
  ctx.stroke();
  if (ws.paperOnDesk) {
    paint(ctx, env, polyB([[x + 40, top], [x + 150, top], [x + 150, top - 8], [x + 44, top - 10]]), "#f4f1ea", { sd: 4, ow: 3.5 });
  }
  if (ws.cupOnDesk) cup(ctx, env, x + 220, top, 1, ws.cupWobble, t);
}
function cup(ctx, env, x, y, s, wob, t, steam = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wob * Math.PI / 180);
  ctx.scale(s, s);
  paint(ctx, env, polyB([[-26, 0], [26, 0], [30, -64], [-30, -64]], true), "#f2eee4", { sd: 9, ow: 4.5 });
  ctx.fillStyle = "#6a3d24";
  ctx.fillRect(-26, -62, 54, 8);
  ctx.strokeStyle = env.outline;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(34, -34, 15, -1.2, 1.2);
  ctx.stroke();
  ctx.strokeStyle = "#f2eee4";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(34, -34, 15, -1.2, 1.2);
  ctx.stroke();
  if (steam) for (let i = 0; i < 3; i++) {
    const ph = (t * 0.55 + i / 3) % 1;
    ctx.strokeStyle = `rgba(235,240,255,${0.55 * (1 - ph)})`;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-12 + i * 12, -70);
    ctx.bezierCurveTo(-12 + i * 12 + Math.sin(ph * 6 + i) * 10 - ph * 8, -70 - ph * 40, -12 + i * 12 - Math.sin(ph * 5) * 10 - ph * 14, -70 - ph * 70, -12 + i * 12 + Math.sin(ph * 4) * 8 - ph * 22, -70 - ph * 100);
    ctx.stroke();
  }
  ctx.restore();
}
function drawCat(ctx, ws, wenv) {
  const c = ws.cat, t = ws.t;
  const env = { ...wenv, ow: 4 };
  const body = "#8a90a6", stripe = "#5b6178", white = "#e8e6ee";
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(c.dir, 1);
  const blink = t % 3.4 > 3.28 ? 0.1 : 1;
  const tailW = (k) => Math.sin(t * 2.4 - k * 1.1) * (10 + k * 5);
  if (c.pose === "peek") {
    const a = clamp(c.vis);
    const bl = t % 2.6 > 2.5 ? 0.1 : 1;
    ctx.fillStyle = `rgba(255,255,255,0)`;
    for (const ex of [-16, 16]) {
      ctx.fillStyle = `rgba(190,255,120,${0.95 * a})`;
      ctx.beginPath();
      ctx.ellipse(ex, -4, 9, 11 * bl, 0, 0, TAU3);
      ctx.fill();
      ctx.fillStyle = `rgba(10,10,20,${a})`;
      ctx.beginPath();
      ctx.ellipse(ex + c.alert * 2, -4, 2.6, 9 * bl, 0, 0, TAU3);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const arch = c.pose === "arch", air = c.pose === "air", run = c.pose === "run";
  const tail = [];
  for (let k = 0; k < 6; k++) tail.push([-44 - k * 9 + (run || air ? -k * 6 : 0), -22 - (arch ? k * 14 : run ? k * 5 : k * 7) + tailW(k) * (arch ? 0.3 : 1)]);
  ctx.strokeStyle = env.outline;
  ctx.lineWidth = arch ? 25 : 17;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(tail[0][0], tail[0][1]);
  for (let k = 1; k < 6; k++) ctx.lineTo(tail[k][0], tail[k][1]);
  ctx.stroke();
  ctx.strokeStyle = body;
  ctx.lineWidth = arch ? 18 : 11;
  ctx.beginPath();
  ctx.moveTo(tail[0][0], tail[0][1]);
  for (let k = 1; k < 6; k++) ctx.lineTo(tail[k][0], tail[k][1]);
  ctx.stroke();
  ctx.strokeStyle = stripe;
  ctx.lineWidth = arch ? 18 : 11;
  ctx.setLineDash([6, 16]);
  ctx.beginPath();
  ctx.moveTo(tail[0][0], tail[0][1]);
  for (let k = 1; k < 6; k++) ctx.lineTo(tail[k][0], tail[k][1]);
  ctx.stroke();
  ctx.setLineDash([]);
  const g2 = c.run * 9;
  const leg = (x0, y0, x1, y1) => paint(ctx, env, capsuleB(x0, y0, 9, x1, y1, 7), body, { sd: 4, ow: 3.5 });
  if (run) {
    leg(-26, -30, -26 + Math.sin(g2) * 30, -4 - Math.max(0, Math.cos(g2)) * 22);
    leg(-12, -28, -12 - Math.sin(g2) * 26, -4 - Math.max(0, -Math.cos(g2)) * 22);
    leg(26, -30, 28 + Math.sin(g2 + 2) * 34, -4 - Math.max(0, Math.cos(g2 + 2)) * 24);
    leg(36, -28, 38 - Math.sin(g2 + 2) * 30, -4 - Math.max(0, -Math.cos(g2 + 2)) * 24);
  } else if (air) {
    leg(-26, -40, -58, -34);
    leg(-14, -40, -46, -22);
    leg(30, -44, 66, -46);
    leg(40, -42, 72, -34);
  } else {
    leg(24, arch ? -52 : -46, arch ? 18 : 26, -4);
    leg(10, arch ? -52 : -44, 8, -4);
  }
  const hy = arch ? -70 : -40;
  paint(ctx, env, run || air ? ellipseB(0, -42, 56, 26) : unionB(ellipseB(-8, hy, arch ? 46 : 44, arch ? 36 : 40), ellipseB(-26, hy + 10, 32, 30)), body, { sd: 10, ow: 4 });
  if (!(run || air)) {
    ctx.fillStyle = white;
    ctx.beginPath();
    ctx.ellipse(22, hy + 4, 14, 26, 0.1, 0, TAU3);
    ctx.fill();
  }
  ctx.strokeStyle = stripe;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-26 + i * 12, hy - 28);
    ctx.lineTo(-22 + i * 12, hy - 12);
    ctx.stroke();
  }
  if (arch) {
    ctx.strokeStyle = env.outline;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = -2.9 + i * 0.4;
      ctx.beginPath();
      ctx.moveTo(-6 + Math.cos(a) * 44, hy + Math.sin(a) * 38);
      ctx.lineTo(-6 + Math.cos(a) * 58, hy + Math.sin(a) * 52);
      ctx.stroke();
    }
  }
  const hx = run || air ? 60 : 34 + Math.sin(t * 0.8) * 3 * (1 - c.alert), hyy = run || air ? -54 : arch ? -96 : -88;
  const earT = Math.sin(t * 7) > 0.96 ? 5 : 0;
  const flat = c.alert > 0.5 || air;
  for (const [ex, tilt] of [[-14, -0.15], [14, 0.15]]) {
    paint(ctx, env, polyB([[hx + ex - 12, hyy - 14], [hx + ex + 12, hyy - 14], [hx + ex + (flat ? tilt * 140 : tilt * 40 + earT), hyy - (flat ? 28 : 46)]]), body, { sd: 4, ow: 3.5 });
  }
  paint(ctx, env, ellipseB(hx, hyy, 29, 25), body, { sd: 8, ow: 4 });
  ctx.fillStyle = white;
  ctx.beginPath();
  ctx.ellipse(hx + 6, hyy + 11, 14, 9, 0, 0, TAU3);
  ctx.fill();
  const ew = 1 + c.alert * 0.5;
  for (const ex of [-10, 12]) {
    ctx.fillStyle = "#c8f06a";
    ctx.beginPath();
    ctx.ellipse(hx + ex, hyy - 3, 8 * ew, 9.5 * ew * blink, 0, 0, TAU3);
    ctx.fill();
    ctx.fillStyle = "#10101a";
    ctx.beginPath();
    ctx.ellipse(hx + ex + 1, hyy - 3, 2.8 - c.alert * 1.6, 8 * ew * blink, 0, 0, TAU3);
    ctx.fill();
    ctx.strokeStyle = env.outline;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(hx + ex, hyy - 3, 8 * ew, 9.5 * ew * blink, 0, 0, TAU3);
    ctx.stroke();
  }
  ctx.fillStyle = "#e88aa0";
  ctx.beginPath();
  ctx.moveTo(hx + 1, hyy + 6);
  ctx.lineTo(hx + 9, hyy + 6);
  ctx.lineTo(hx + 5, hyy + 11);
  ctx.fill();
  ctx.strokeStyle = env.outline;
  ctx.lineWidth = 1.8;
  for (const s of [-1, 1]) for (const d of [-3, 4]) {
    ctx.beginPath();
    ctx.moveTo(hx + 5 + s * 8, hyy + 9);
    ctx.lineTo(hx + 5 + s * 30, hyy + 9 + d + (air ? -5 : 0));
    ctx.stroke();
  }
  ctx.restore();
}
function drawForeground(ctx, ws) {
  const t = ws.t;
  layerCam(ctx, ws, 1.38);
  const sw = Math.sin(t * 1.3) * 10 + ws.gust * 20;
  const env = makeEnv({ ow: 4.5 });
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(850, -400);
  ctx.quadraticCurveTo(850 + sw, 400, 870 + sw * 1.6, 900);
  ctx.stroke();
  const leaf = (bx, by, sx) => {
    for (let i = 0; i < 4; i++) {
      const a = -0.9 + i * 0.5 + Math.sin(t * 1.5 + i) * 0.05 + ws.gust * 0.1;
      paint(ctx, env, capsuleB(bx, by, 14, bx + Math.sin(a) * 260 * sx, by - Math.cos(a) * 260, 5), mixC("#2e7f55", "#1f4f7a", ws.m * 0.3), { sd: 8, ow: 4.5 });
    }
  };
  leaf(2060, 2150, 1);
  leaf(190, 2160, -1);
  layerCam(ctx, ws, 1.12);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 28; i++) {
    const x = ((hash(i) * 2600 + t * (6 + hash(i + 3) * 8) * (ws.windX > 0 ? 1 : -1)) % 2600 + 2600) % 2600 - 300;
    const y = 300 + hash(i * 2.2) * 1200 + Math.sin(t * 0.7 + i) * 18;
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t * 0.9 + i));
    ctx.beginPath();
    ctx.arc(x, y, 2 + hash(i) * 2.2, 0, TAU3);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// src/ep/story.ts
var RX_DESK = 1320;
var TAU4 = Math.PI * 2;
var CUES = {
  WRITE0: 23.95,
  WRITE1: 25.7,
  FOLD1: 26.15,
  FOLD2: 26.8,
  FOLD3: 27.45,
  FOLD4: 28.1,
  PICK_PAPER: 23.55,
  TOSS: 29.95,
  CUP_PICK: 30.7,
  SIP: 31,
  CUP_DOWN: 37.05,
  SHRUG: 33.4,
  POINT: 35.55,
  TEXT: 36.95
};
var MOVES = [
  { t0: 8, t1: 10.4, dir: -1, steps: 2, style: "sad" },
  { t0: 11.4, t1: 13.8, dir: 1, steps: 2, style: "sad" },
  { t0: 21.5, t1: 23.35, dir: 1, steps: 3, style: "strut" },
  { t0: T.RUN, t1: T.RUN + 1.3, dir: 1, steps: 3, style: "run" }
];
var RAMP = { sad: [0.45, 0.4], strut: [0.35, 0.3], run: [0.5, 0.25] };
var START_X = 600;
var moveStartX = [];
{
  let x = START_X;
  for (const m of MOVES) {
    moveStartX.push(x);
    x += m.dir * m.steps * STYLES[m.style].D / 2;
  }
}
function moveDist(m, tt) {
  const st = STYLES[m.style];
  const dist = m.steps * st.D / 2;
  const [r1, r2] = RAMP[m.style];
  const Tm = m.t1 - m.t0;
  const vmax = dist / (Tm - (r1 + r2) / 2);
  if (tt <= 0) return 0;
  if (tt >= Tm) return dist;
  if (tt < r1) return vmax * tt * tt / (2 * r1);
  if (tt > Tm - r2) {
    const q = Tm - tt;
    return dist - vmax * q * q / (2 * r2);
  }
  return vmax * r1 / 2 + vmax * (tt - r1);
}
function locoAt(t) {
  let x = START_X;
  for (let i = 0; i < MOVES.length; i++) {
    const m = MOVES[i];
    const dist = m.steps * STYLES[m.style].D / 2;
    if (t >= m.t0 && t < m.t1) {
      const s = moveDist(m, t - m.t0);
      return { moving: true, x: moveStartX[i] + m.dir * s, s, e: dist - s, phase: startPhase(m.style) + s / STYLES[m.style].D, style: m.style, dir: m.dir, idx: i };
    }
    if (t >= m.t1) x = moveStartX[i] + m.dir * dist;
  }
  return { moving: false, x, s: 0, e: 0, phase: 0, style: "sad", dir: 1, idx: -1 };
}
function bakeSteps() {
  const out = [];
  MOVES.forEach((m) => {
    const st = STYLES[m.style];
    let prev = startPhase(m.style);
    for (let t = m.t0; t <= m.t1 + 1e-3; t += 1 / 240) {
      const ph = startPhase(m.style) + moveDist(m, t - m.t0) / st.D;
      if (Math.floor(ph * 2) > Math.floor(prev * 2)) out.push({ t, kind: m.style === "run" ? "run" : m.style === "strut" ? "hard" : "soft" });
      prev = ph;
    }
    out.push({ t: m.t1, kind: m.style === "run" ? "hard" : "soft" });
  });
  return out;
}
var rest = { aAbd: 9, aSw: 4, aFl: 14, aTw: 0, aWr: 0, bAbd: 9, bSw: 4, bFl: 14, bTw: 0, bWr: 0 };
var clasp = { aAbd: 14, aSw: 26, aFl: 62, aTw: 60, aWr: 0, bAbd: 14, bSw: 26, bFl: 62, bTw: 60, bWr: 0 };
var chestB = { bAbd: 12, bSw: 36, bFl: 128, bTw: 74, bWr: 8 };
var hangA = { aAbd: 8, aSw: 6, aFl: 18, aTw: 0, aWr: 0 };
var openA = { aAbd: 24, aSw: 50, aFl: 76, aTw: 16, aWr: 0 };
var pointA = { aAbd: 8, aSw: 86, aFl: 14, aTw: 0, aWr: 0 };
var fistsHip = { aAbd: 34, aSw: -6, aFl: 94, aTw: -36, aWr: 0, bAbd: 34, bSw: -6, bFl: 94, bTw: -36, bWr: 0 };
var shrugArms = { aAbd: 40, aSw: 22, aFl: 86, aTw: -6, aWr: 0, bAbd: 40, bSw: 22, bFl: 86, bTw: -6, bWr: 0 };
var K = (t, v = {}, hands, ease) => ({ t, v, hands, ease });
var bodyKeys = [
  K(0, { ...clasp, lean: 7, hPitch: 20, hRoll: 3, shrug: -6, drop: 6 }, ["grip", "grip"]),
  K(2.4, {}),
  K(3, { lean: 3, hPitch: 4, hRoll: -2, drop: 2 }),
  K(4.8, { lean: 6, hPitch: 12, hRoll: 3, shrug: -4 }),
  K(5.5, { shrug: -9, hPitch: 17, lean: 8 }),
  K(6, { shrug: 10, lean: 3, hPitch: 6 }, void 0, "out"),
  K(6.8, { shrug: -4, lean: 6, hPitch: 10 }),
  K(7.5, { lean: 4, hPitch: 8, ...rest, ...chestB, drop: 0, shrug: -2 }, ["relaxed", "flat"]),
  K(8, { ...hangA, gB: 0, gA: 1, hPitch: 13, lean: 5 }),
  K(10.4, { hPitch: 11 }),
  K(10.9, { hPitch: 2, lean: 2, hRoll: -4 }),
  K(11.4, { hPitch: 12, lean: 4, hRoll: 0 }),
  K(13.8, { hPitch: 12 }),
  K(14.4, { hPitch: 15, lean: 7, shrug: -7, hRoll: 4, gA: 0 }),
  K(15.2, { hPitch: 12 }),
  K(15.75, { lean: 1, hPitch: 2, shrug: 4, hRoll: -2, ...openA }, [void 0, "flat"]),
  K(16.4, { hPitch: 4, hRoll: 2, aAbd: 20, aSw: 44, aFl: 70 }, ["open"]),
  K(17.5, { ...hangA, hPitch: 5 }, ["relaxed"]),
  K(18.3, { lean: 2, hPitch: 3, shrug: 2 }),
  K(19, { lean: 1, shrug: 3 }),
  K(19.07, { lean: -3, shrug: 11, hPitch: 0 }, void 0, "out"),
  K(19.4, { lean: 1, shrug: 2, hPitch: 3 }),
  K(19.9, { lean: 3, shrug: 6, hPitch: 2 }),
  // deep inhale
  K(20.5, { lean: 3, shrug: 6, hPitch: 2 }),
  K(20.62, { lean: 2, shrug: 5, hPitch: 2 }),
  K(20.76, { lean: -6, hPitch: -10, shrug: 7, hRoll: 5, bAbd: 9, bSw: 4, bFl: 14, bTw: 0, bWr: 0 }, ["relaxed", "relaxed"], "snap"),
  K(20.88, { aAbd: 20, aSw: 58, aFl: 148, aTw: 12, drop: 4 }, ["flat"], "out"),
  K(21, { aTw: -16, aSw: 62, hPitch: -8 }, void 0, "smooth"),
  K(21.2, { ...fistsHip, drop: 12, lean: -3, hPitch: -6, hRoll: 3, shrug: 2 }, ["fist", "fist"]),
  K(21.4, { drop: 8, hRoll: 0 }),
  K(21.5, { ...rest, aFl: 30, bFl: 30, gA: 0, gB: 0, drop: 0, hPitch: -4, lean: -2, shrug: 0, grv: 0 }, ["relaxed", "relaxed"]),
  K(21.75, { ...pointA, gA: 0, gB: 1, hPitch: -3 }, ["point"]),
  K(22.55, { ...pointA, gA: 0 }),
  K(22.8, { ...rest, aFl: 30, gA: 1 }, ["relaxed"]),
  K(23.35, { gA: 0, gB: 0, drop: 6, lean: 2, hPitch: 6, grv: 0.35 }),
  K(23.5, {}, [void 0, "grip"]),
  K(24.1, {}, ["grip"]),
  K(28.3, {}, ["grip", "relaxed"]),
  K(24.4, { hPitch: 22, lean: 6 }),
  K(25.7, { hPitch: 20, lean: 6 }),
  K(26.4, { hPitch: 24, lean: 7 }),
  K(28.1, { hPitch: 18, lean: 6 }),
  K(28.6, { hPitch: -4, lean: 5, drop: 10 }, void 0, "out"),
  K(28.95, { hPitch: -6, lean: 11, drop: 16 }, void 0, "out"),
  K(29.5, { lean: 2, hPitch: -8, drop: 8, grv: 0.5 }, void 0, "out"),
  K(29.65, { ...pointA, hRoll: -3, lean: 6, hPitch: -4 }, ["point", "fist"], "out"),
  K(30.25, { lean: 1, hRoll: 2 }),
  K(30.7, { ...rest, aFl: 30, gA: 0, hPitch: 0, grv: 0.3 }, ["relaxed", "grip"]),
  K(31.55, { hPitch: -10, lean: -3 }),
  // head back for the sip
  K(31.85, { hPitch: -2, lean: 2 }),
  K(32.4, { ...shrugArms, shrug: 20, hRoll: -6, lean: 0, aWr: 14 }, ["open", "grip"]),
  K(33.2, { shrug: 4, hRoll: 0 }),
  K(33.45, { shrug: 22, hRoll: 7, hPitch: 2 }, ["open", "grip"], "out"),
  K(34.2, { shrug: 6, hRoll: 2 }),
  K(34.65, { aAbd: 8, aSw: 6, aFl: 20, aTw: 0, hRoll: -2, hPitch: -4, shrug: 3, lean: 1 }, ["relaxed"]),
  K(35.4, { ...pointA, lean: 4, hPitch: -4, hRoll: -4 }, ["point"], "out"),
  K(36.3, { aFl: 20 }),
  K(36.75, { ...rest, aFl: 30, hRoll: 0, hPitch: 0, lean: 2 }, ["relaxed"]),
  K(37.5, { drop: 56, lean: 24, hPitch: 8, aSw: -34, aFl: 60, aAbd: 4, bSw: 30, bFl: 70, gA: 1, gB: 1 }, ["fist", "fist"], "smooth"),
  // anticipation crouch
  K(37.93, { drop: 0, lean: 0, hPitch: 0, aSw: 4, aFl: 14, aAbd: 9, bSw: 4, bFl: 14, bAbd: 9, gA: 1, gB: 1, grv: 0 }, void 0, "out"),
  K(41, { drop: 0, lean: 0 })
];
var bodyTrack = new Track({ ...BODY_DEF }, bodyKeys);
var pxA = RX_DESK;
var deskUp = GROUND_Y - DESK.top;
var ikKeys = [
  K(0, { ikAw: 0, ikBw: 0 }),
  K(23.25, { ikBw: 0, ikBx: RX_DESK + 20, ikBy: 330, ikBz: 60 }),
  K(23.55, { ikBw: 1, ikBx: DESK.x + 62, ikBy: deskUp + 14, ikBz: 70 }, void 0, "smooth"),
  K(23.95, { ikBx: pxA + 112, ikBy: 548, ikBz: 92 }),
  K(23.7, { ikAw: 0, ikAx: RX_DESK + 40, ikAy: 420, ikAz: 40 }),
  K(24.15, { ikAw: 1, ikAx: pxA + 118, ikAy: 560, ikAz: 98 }),
  K(25.7, { ikAx: pxA + 118, ikAy: 560 }),
  K(25.95, { ikAx: pxA + 100, ikAy: 536, ikBx: pxA + 100, ikBy: 512, ikAz: 100, ikBz: 100 }),
  K(26.15, { ikAy: 500, ikBy: 470 }, void 0, "out"),
  K(26.32, { ikAy: 536, ikBy: 512 }),
  K(26.8, { ikAy: 500, ikBy: 470 }, void 0, "out"),
  K(26.97, { ikAy: 538, ikBy: 514 }),
  K(27.45, { ikAy: 504, ikBy: 476 }, void 0, "out"),
  K(27.62, { ikAy: 540, ikBy: 516 }),
  K(28.1, { ikAy: 508, ikBy: 480 }, void 0, "out"),
  K(28.25, { ikAx: pxA + 150, ikAy: 585, ikAz: 150, ikBw: 0 }, void 0, "out"),
  K(28.9, { ikAx: pxA + 150, ikAy: 592, ikAz: 150 }),
  K(29.1, { ikAx: pxA - 40, ikAy: 430, ikAz: -90 }, void 0, "out"),
  K(29.5, { ikAx: pxA - 40, ikAy: 430, ikAz: -90 }),
  K(29.62, { ikAx: pxA + 40, ikAy: 520, ikAz: 60, ikAw: 0 }, void 0, "out"),
  K(30.3, { ikBw: 0, ikBx: RX_DESK + 40, ikBy: 360, ikBz: 70 }),
  K(30.7, { ikBw: 1, ikBx: DESK.x + 148, ikBy: deskUp + 22, ikBz: 70 }, void 0, "smooth"),
  K(31, { ikBx: pxA + 56, ikBy: 676, ikBz: 70 }, void 0, "smooth"),
  K(31.7, { ikBx: pxA + 56, ikBy: 686 }),
  K(32, { ikBx: pxA + 78, ikBy: 520, ikBz: 92 }),
  K(36.6, { ikBx: pxA + 78, ikBy: 520 }),
  K(37.05, { ikBx: DESK.x + 148, ikBy: deskUp + 24, ikBz: 70 }, void 0, "smooth"),
  K(37.4, { ikBw: 0 })
];
var ikTrack = new Track({ ...BODY_DEF }, ikKeys);
var yawKeys = [
  K(0, { yaw: 0 }),
  K(7.55, { yaw: 0 }),
  K(8, { yaw: -90 }),
  K(10.4, { yaw: -90 }),
  K(11.3, { yaw: 90 }),
  K(13.8, { yaw: 90 }),
  K(14.5, { yaw: 0 }),
  K(21.25, { yaw: 0 }),
  K(21.5, { yaw: 90 }),
  K(23.35, { yaw: 90 }),
  K(23.85, { yaw: 52 }),
  K(24.4, { yaw: 34 }),
  K(28.1, { yaw: 22 }),
  K(29.4, { yaw: 0 }),
  K(30.35, { yaw: 54 }),
  K(31.6, { yaw: 24 }),
  K(32.2, { yaw: 8 }),
  K(34.5, { yaw: 0 }),
  K(36.6, { yaw: 0 }),
  K(36.95, { yaw: 50 }),
  K(37.5, { yaw: 40 }),
  K(37.9, { yaw: 90 }),
  K(42, { yaw: 90 })
];
var yawTrack = new Track({ yaw: 0 }, yawKeys);
var base = { ...FACE_DEF };
var F = (o) => ({ ...base, ...o });
var guilt = F({ browAi: 9, browBi: 9, browAa: -10, browBa: -10, browAy: -3, browBy: -3, eyeA: 0.72, eyeB: 0.76, slantA: -8, slantB: -7, lookY: 0.6, lookX: -0.25, shine: 0.7, wet: 0.4, smA: -0.4, smB: -0.28, press: 0.25, worry: 0.5, pale: 0.08, blush: 0.12, trem: 0.15 });
var hopeful = F({ browAi: 13, browBi: 12, browAa: -13, browBa: -11, browAy: 3, browBy: 1, eyeA: 0.97, eyeB: 1, lookY: -0.05, lookX: 0.05, shine: 0.95, wet: 0.55, smA: -0.2, smB: -0.12, worry: 0.6, pale: 0.06, trem: 0.25 });
var sigh = F({ browAi: 6, browBi: 6, browAa: -6, browBa: -6, eyeA: 0.3, eyeB: 0.32, lookY: 0.9, shine: 0.6, wet: 0.5, mOpen: 0.28, mWide: -0.6, smA: -0.3, smB: -0.2, worry: 0.3 });
var sincere = F({ browAi: 11, browBi: 12, browAa: -12, browBa: -9, browAy: 2, browBy: 0, eyeA: 0.9, eyeB: 0.93, lookY: 0, shine: 0.9, wet: 0.55, smA: -0.22, smB: -0.34, worry: 0.45, pale: 0.1, trem: 0.25 });
var bite = F({ ...sincere, bite: 1, press: 0.5, eyeA: 0.78, eyeB: 0.8, lookY: 0.45, lookX: 0.45, smA: -0.1, smB: -0.1 });
var weepy = F({ browAi: 15, browBi: 15, browAa: -17, browBa: -16, browAy: 1, browBy: 1, eyeA: 0.66, eyeB: 0.64, squint: 0.28, slantA: -6, slantB: -6, lookY: 0.3, shine: 1.1, wet: 1, smA: -0.62, smB: -0.55, trem: 0.9, worry: 0.8, blush: 0.32, pale: 0.05, press: 0.15 });
var brave = F({ browAi: 9, browBi: 9, browAa: -9, browBa: -9, browAy: 3, browBy: 3, eyeA: 0.86, eyeB: 0.86, shine: 1, wet: 0.85, press: 0.55, smA: -0.08, smB: -0.15, trem: 0.55, worry: 0.4, blush: 0.2 });
var planFlash = F({ ...sincere, smA: 0.5, smB: -0.1, browAy: 6, browAa: 6, browAi: 0, eyeA: 0.8, squint: 0.2 });
var startle = F({ ...sincere, eyeA: 1.18, eyeB: 1.2, browAy: 10, browBy: 10, browAi: 6, browBi: 6, browAa: -6, browBa: -6, pupil: 0.6, mOpen: 0.22, mWide: -0.2, smA: 0, smB: 0, wet: 0.7, pale: 0.25 });
var hold = F({ ...hopeful, eyeA: 1.02, eyeB: 1, wet: 0.88, trem: 0.5, press: 0.2, browAy: 4, streak: 1 });
var cold = F({ eyeA: 0.58, eyeB: 0.55, slantA: 12, slantB: 14, browAa: 18, browBa: 20, browAy: -6, browBy: -7, squint: 0.25, pupil: 0.8, press: 0.7, smA: 0, smB: 0, nose: 0.3, red: 0.1, nostril: 0.5 });
var smirk = F({ eyeA: 0.62, eyeB: 0.6, slantA: 6, slantB: 8, browAy: 10, browAa: -3, browBy: -4, browBa: 14, smA: 0.95, smB: 0.1, squint: 0.35, teeth: 0.2, nostril: 0.2, tongue: 0.2 });
var talkS = F({ ...smirk, smA: 0.7, smB: 0.25, browAy: 8, teeth: 0.25 });
var focus = F({ ...smirk, eyeA: 0.55, eyeB: 0.5, lookY: 0.7, browAy: 2, browBy: -2, browAa: 8, browBa: 12, smA: 0.5, smB: 0.2, tongue: 0.6 });
var sly = F({ ...smirk, browAy: 14, browBy: 0, smA: 1, smB: 0.4, teeth: 0.5, blush: 0 });
var shout = F({ ...smirk, browAy: 6, browBy: 6, browAa: 10, browBa: 12, smA: 0.4, smB: 0.4, teeth: 1, red: 0.18, vein: 0.7, nostril: 1, squint: 0.2, sweat: 0 });
var smug = F({ ...smirk, smA: 0.8, smB: 0.5, browAy: 8, browBy: 4, browBa: 4, blush: 0, squint: 0.45, teeth: 0.4 });
var shrugF = F({ ...smirk, browAy: 12, browBy: 12, browAa: -8, browBa: -8, smA: -0.45, smB: -0.45, press: 0.4, squint: 0, teeth: 0, tongue: 0 });
var grin = F({ ...smirk, browAy: 8, browBy: 8, browAa: 0, browBa: 0, smA: 1, smB: 1, teeth: 1, squint: 0.55, mOpen: 0.2, mWide: 0.9, nostril: 0.3 });
var faceKeys = [
  { t: 0, f: guilt },
  { t: 2.5, f: guilt },
  { t: 3, f: hopeful },
  { t: 4.5, f: hopeful },
  { t: 5, f: guilt },
  { t: 5.6, f: sigh },
  { t: 6.2, f: sigh },
  { t: 6.9, f: sincere },
  { t: 9.1, f: sincere },
  { t: 9.4, f: bite },
  { t: 10.2, f: bite },
  { t: 10.7, f: sincere },
  { t: 11.9, f: sincere },
  { t: 12.6, f: weepy },
  { t: 14.6, f: weepy },
  { t: 15.2, f: brave },
  { t: 15.75, f: hopeful },
  { t: 17.2, f: sincere },
  { t: 18.4, f: sincere },
  { t: 18.5, f: planFlash, ease: "out" },
  { t: 18.66, f: sincere },
  { t: 18.95, f: sincere },
  { t: 19.03, f: startle, ease: "out" },
  { t: 19.4, f: hold },
  { t: 20.5, f: hold },
  { t: 20.7, f: hold },
  { t: 20.78, f: cold, ease: "snap" },
  { t: 21, f: cold },
  { t: 21.25, f: smirk },
  { t: 21.55, f: talkS },
  { t: 23.4, f: talkS },
  { t: 23.7, f: focus },
  { t: 25.7, f: focus },
  { t: 26, f: smug },
  { t: 28.1, f: smug },
  { t: 28.4, f: sly },
  { t: 29, f: sly },
  { t: 29.5, f: shout },
  { t: 30.3, f: smug },
  { t: 30.9, f: smug },
  { t: 31.9, f: shrugF },
  { t: 33.2, f: shrugF },
  { t: 33.4, f: F({ ...shrugF, browAy: 16, browBy: 16 }) },
  { t: 34.4, f: shrugF },
  { t: 34.65, f: talkS },
  { t: 35.4, f: shout },
  { t: 36.4, f: talkS },
  { t: 36.9, f: grin },
  { t: 42, f: grin }
];
function faceAt(t) {
  const ks = faceKeys;
  if (t <= ks[0].t) return ks[0].f;
  if (t >= ks[ks.length - 1].t) return ks[ks.length - 1].f;
  let i = 0;
  while (i < ks.length - 1 && ks[i + 1].t <= t) i++;
  const a = ks[i], b = ks[i + 1];
  const u = (t - a.t) / (b.t - a.t);
  const e = b.ease === "snap" ? smooth((u - 0.7) / 0.3) : b.ease === "out" ? 1 - Math.pow(1 - clamp(u), 3) : smooth(u);
  const o = {};
  for (const k in a.f) o[k] = lerp(a.f[k], b.f[k], e);
  return o;
}
var blinkTimes = [];
{
  let tt = 1.2, k = 0;
  while (tt < T.END) {
    blinkTimes.push(tt);
    tt += 2 + hash(k++ * 3.7) * 2;
  }
  blinkTimes.push(6.9, 14.95, 20.38, 18.72, 21.62, 30.35, 38);
  blinkTimes.sort((a, b) => a - b);
}
function blinkAt(t, slow) {
  const d = 0.17 * (1 + slow * 0.6);
  for (const b of blinkTimes) {
    const u = (t - b) / d;
    if (u < 0 || u > 1) continue;
    return u < 0.32 ? u / 0.32 : u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5;
  }
  return 0;
}
var TEARS = [[12.9, 0], [14.1, 1], [16.6, 0], [17.7, 1], [19.5, 0]];
var WIPE = T.TWIST + 0.5;
var camTrack = new Track({ follow: 0, ax: 600, fx: 0, cy: 1010, zoom: 1, roll: 0 }, [
  K(0, { follow: 0, ax: 600, cy: 1010, zoom: 0.98 }),
  K(6.8, { cy: 990, zoom: 1.18 }),
  K(7.9, { follow: 1, fx: 0, cy: 990, zoom: 1.28 }),
  K(14.6, { cy: 960, zoom: 1.4 }),
  K(16, { cy: 905, zoom: 1.9 }),
  K(19.4, { cy: 852, zoom: 3 }),
  K(20.55, { cy: 846, zoom: 3.2 }),
  K(20.8, { cy: 850, zoom: 4 }, void 0, "out"),
  K(21.4, { cy: 1010, zoom: 1.55, roll: -0.045 }),
  K(21.55, { fx: 130 }),
  K(23.3, { fx: 90, zoom: 1.5, roll: -0.03 }),
  K(24.5, { cy: 935, zoom: 1.95, roll: 0, fx: 45 }),
  K(28, { zoom: 2.3, cy: 885, fx: 25 }),
  K(28.9, { zoom: 2.95, cy: 850, fx: 6 }, void 0, "out"),
  K(29.45, { zoom: 2.3 }),
  K(29.62, { zoom: 2.9, roll: 0.03 }, void 0, "out"),
  K(30.4, { zoom: 1.75, cy: 960, roll: 0, fx: 55 }),
  K(33.3, { zoom: 1.95, cy: 930, fx: 30 }),
  K(35.4, { zoom: 2.35, cy: 880, fx: 12 }, void 0, "out"),
  K(36.8, { zoom: 1.7, cy: 960, fx: 60 }),
  K(37.7, { follow: 1, zoom: 1.35, fx: 140, cy: 1e3 }),
  K(38.1, { follow: 0, ax: 1700, zoom: 1.12, cy: 1030, fx: 0 }),
  K(39.5, { ax: 1760, zoom: 1.08 }),
  K(42, { ax: 1760 })
]);
var SHAKES = [[19.02, 7, 4], [T.TWIST + 0.26, 24, 7], [T.PHONK, 14, 5], [28.95, 14, 6], [29.62, 18, 6], [35.55, 10, 6], [T.SLAM, 30, 4.5], [CUES.PICK_PAPER, 2, 8]];
var Story = class {
  lip = new LipSync();
  duration = T.END;
  fanTab;
  constructor() {
    const n = Math.ceil(T.END * 120) + 2;
    this.fanTab = new Float32Array(n);
    let a = 0;
    for (let i = 0; i < n; i++) {
      this.fanTab[i] = a;
      a += this.fanSpeed(i / 120) / 120;
    }
  }
  fanSpeed(t) {
    let w = 9;
    if (t > 19 && t < 20.2) w = lerp(9, 2.5, smooth((t - 19) / 0.25));
    if (t >= 20.2 && t < 21.5) w = lerp(2.5, 9, smooth((t - 20.2) / 1.3));
    if (t >= 21.5) w = 12;
    return w;
  }
  audioPlan() {
    return { steps: bakeSteps(), cues: CUES };
  }
  // ------------- character kinematics
  core(t, withFace = true) {
    const tr = bodyTrack.sample(t);
    const ik = ikTrack.sample(t).v;
    const body = { ...tr.v };
    for (const k of ["ikAw", "ikAx", "ikAy", "ikAz", "ikBw", "ikBx", "ikBy", "ikBz"]) body[k] = ik[k];
    const lo = locoAt(t);
    const yaw = lo.moving ? lo.dir * 90 : yawTrack.sample(t).v.yaw;
    const mv = lo.moving ? 1 : 0;
    const br = Math.sin(t * TAU4 / 3.3);
    body.chest = 0.5 + 0.5 * br;
    body.shrug += br * 2.2;
    body.lean += br * 0.5;
    body.shiftX += vnoise(t * 0.45) * 7 * (1 - mv);
    body.bend += vnoise(t * 0.3 + 7) * 1.8 * (1 - mv);
    body.hYaw += vnoise(t * 0.5) * 2.2;
    body.hPitch += vnoise(t * 0.37 + 3) * 1.6;
    body.hRoll += vnoise(t * 0.29 + 9) * 1.3;
    body.aFl += br * 1.5;
    body.bFl += br * 1.5;
    const L = this.lip.at(t);
    if (L.speaking) {
      body.hPitch += L.emph * (L.tone === "savage" ? 6 : 3.5) - L.open * 1.2;
      body.hRoll += Math.sin(t * 2.3) * 1.2;
      if (body.ikAw < 0.5) body.aFl += L.emph * 7;
      if (body.ikBw < 0.5) body.bFl += L.emph * 5;
      body.shrug += L.emph * 2.5;
    }
    if (body.grv > 0.01 && t >= T.PHONK) {
      const b = (t - T.PHONK) / BEAT;
      const fr = b - Math.floor(b);
      const hit = Math.exp(-fr * 4.2);
      body.drop += body.grv * 20 * hit * (1 - mv);
      body.hPitch += body.grv * 7 * hit;
      body.shrug += body.grv * 5 * hit;
      body.shiftX += body.grv * 10 * Math.sin(b * Math.PI) * (1 - mv);
      body.hRoll += body.grv * 3 * Math.sin(b * Math.PI);
    }
    let feet;
    if (lo.moving) {
      const st = STYLES[lo.style];
      const edge = Math.min(lo.s, lo.e);
      const liftRamp = smooth(edge / 45);
      const amp = smooth(edge / 90);
      const g2 = gaitPose(lo.style, lo.phase, yaw, liftRamp, amp);
      feet = g2.feet;
      const gw = body.gW;
      body.drop += g2.body.drop * gw;
      body.shiftX += g2.body.shiftX * gw;
      body.lean += g2.body.lean * gw;
      body.hipTw += g2.body.hipTw * gw;
      body.twist += g2.body.twist * gw;
      body.shrug += g2.body.shrug * gw;
      body.aSw += g2.body.aSw * body.gA;
      body.aFl += g2.body.aFl * body.gA * 0.8;
      body.aAbd += g2.body.aAbd * body.gA;
      body.bSw += g2.body.bSw * body.gB;
      body.bFl += g2.body.bFl * body.gB * 0.8;
      body.bAbd += g2.body.bAbd * body.gB;
      body.hPitch += st.headNod * Math.sin(lo.phase * TAU4 * 2) * amp;
      if (lo.style === "run") {
        body.lift = Math.max(0, 0);
      }
    } else feet = standFeet(yaw, body.lift, body.tuck);
    const rootX = lo.x;
    const iks = [
      body.ikAw > 1e-3 ? { w: body.ikAw, target: [body.ikAx - rootX, body.ikAy, body.ikAz] } : null,
      body.ikBw > 1e-3 ? { w: body.ikBw, target: [body.ikBx - rootX, body.ikBy, body.ikBz] } : null
    ];
    const sw = pulse(t, CUES.WRITE0, CUES.WRITE1, 0.2, 0.15);
    if (iks[0] && sw > 0.01) {
      iks[0].target = [iks[0].target[0] + Math.sin(t * 17) * 15 * sw, iks[0].target[1] + Math.sin(t * 23) * 6 * sw, iks[0].target[2]];
    }
    const input = { yaw, body, feet, ik: iks };
    const sk = computeSkeleton(input);
    const out = { x: rootX, sk, input, hands: tr.hands, face: withFace ? this.faceFor(t, L) : FACE_DEF, yaw, loco: lo };
    return out;
  }
  faceFor(t, L) {
    const f = { ...faceAt(t) };
    const open0 = f.eyeA;
    const slow = clamp(f.wet - 0.4, 0, 1);
    const bl = blinkAt(t, slow);
    const bl2 = blinkAt(t - 0.012, slow);
    f.eyeA = open0 * (1 - bl2);
    f.eyeB = f.eyeB * (1 - bl);
    f.lookX += vnoise(t * 1.3) * 0.07;
    f.lookY += vnoise(t * 1.1 + 5) * 0.05;
    if (t > 17.6 && t < 19) {
      f.lookX += Math.sin(t * 5.5) * 0.22 * pulse(t, 17.6, 19, 0.3, 0.3);
    }
    const tr = f.trem;
    f.smA += tr * 0.16 * Math.sin(t * 36);
    f.smB += tr * 0.16 * Math.sin(t * 36 + 1.9);
    f.browAi += tr * 1.6 * Math.sin(t * 27);
    f.browBi += tr * 1.6 * Math.sin(t * 27 + 1);
    f.browAy += L.emph * 3;
    f.browBy += L.emph * 2;
    let open = L.open, wide = L.wide, speaking = L.speaking;
    for (const b of BEEPS) if (t >= b.t && t <= b.t + b.dur) {
      speaking = true;
      open = 0.5 + 0.5 * Math.abs(Math.sin((t - b.t) * 20));
      wide = Math.sin((t - b.t) * 13) * 0.8;
    }
    if (speaking) {
      f.mOpen = Math.max(f.mOpen * 0.4, open);
      f.mWide = f.mWide * 0.4 + wide * 0.9;
      if (L.tone === "savage" || open > 0.7) f.teeth = Math.max(f.teeth, open > 0.5 ? 0.7 : f.teeth);
      f.press *= 1 - clamp(open * 2);
      f.bite *= 1 - clamp(open * 3);
    }
    f.tearA = 0;
    f.tearB = 0;
    f.dropA = 0;
    f.dropB = 0;
    for (const [t0, side] of TEARS) {
      const u = (t - t0) / 1.9;
      if (u > 0 && u < 1) {
        if (side === 0) f.tearA = u;
        else f.tearB = u;
      }
      const fall = t - t0 - 1.9;
      if (fall > 0 && fall < 0.5) {
        const d = 0.5 * 2600 * fall * fall;
        if (side === 0) f.dropA = d;
        else f.dropB = d;
      }
    }
    if (t >= WIPE) {
      f.tearA = 0;
      f.tearB = 0;
      f.dropA = 0;
      f.dropB = 0;
    }
    const tearStart = 13.5;
    f.streak = (t > tearStart ? smooth((t - tearStart) / 1) : 0) * (t < WIPE ? 1 : 1 - smooth((t - WIPE) / 0.1));
    if (t >= WIPE) f.wet = 0;
    const ts = T.SHADES;
    if (t >= ts) {
      const tau = t - ts, fallT = 0.21;
      f.shades = 1;
      if (tau < fallT) f.shadesY = 1250 * (1 - (tau / fallT) ** 2);
      else {
        const b = tau - fallT;
        f.shadesY = 26 * Math.exp(-b * 11) * Math.abs(Math.sin(b * 22));
        f.flare = Math.exp(-b * 6) * (b < 0.5 ? 1 : 0);
      }
    }
    return f;
  }
  // ------------- world state at t
  worldState(t, S, cam, cat) {
    const m = smooth((t - (T.TWIST + 0.2)) / 0.06);
    let flash = 0;
    const lt = t - T.LIGHTNING;
    if (lt > 0 && lt < 0.9) flash = lt < 0.06 ? 1 : lt < 0.1 ? 0.15 : lt < 0.2 ? 0.85 : Math.max(0, 0.5 * (1 - (lt - 0.2) / 0.7));
    if (t > 13.3 && t < 13.5) flash = Math.max(flash, 0.35 * (1 - (t - 13.3) / 0.2));
    const tw = t - (T.TWIST + 0.26);
    if (tw > 0 && tw < 0.18) flash = Math.max(flash, 0.7 * (1 - tw / 0.18));
    const b = (t - T.PHONK) / BEAT;
    const beatPulse = t >= T.PHONK ? Math.exp(-(b - Math.floor(b)) * 4) : 0;
    const gust = clamp(0.12 + vnoise(t * 0.5) * 0.1 + pulse(t, 4.6, 6.6, 0.8, 1) * 0.35 + pulse(t, 13.8, 15.2, 0.6, 0.8) * 0.4 + pulse(t, 18.9, 20.6, 0.2, 1) * 0.8 + (m > 0.5 ? 0.25 : 0) + pulse(t, T.SLAM, T.SLAM + 1.4, 0.03, 0.8));
    let door = 0;
    if (t > 19.2) door = 17 * smooth((t - 19.2) / 0.9);
    if (t > T.SLAM) {
      const k = t - T.SLAM;
      door = k < 0.13 ? lerp(17, 0, smooth(k / 0.13)) : 5 * Math.exp(-(k - 0.13) * 9) * Math.abs(Math.sin((k - 0.13) * 16));
    }
    const decay = (t0, a, k, w) => t > t0 ? a * Math.exp(-(t - t0) * k) * Math.cos((t - t0) * w) : 0;
    const frameSwing = decay(T.TWIST + 0.26, 4, 2.2, 9) + decay(T.SLAM, 11, 1.3, 8) + decay(CUES.PICK_PAPER, 1.5, 2, 8);
    const lampSwing = decay(T.SLAM, 7, 1.5, 7) + decay(CUES.PICK_PAPER, 2.5, 2, 10);
    const wob = decay(T.SLAM, 5, 3.5, 26) + decay(CUES.CUP_DOWN, 3.5, 5, 28);
    const react = pulse(t, T.TWIST + 0.3, T.TWIST + 5.8, 0.4, 1.2) + pulse(t, T.SLAM, T.SLAM + 3, 0.2, 1);
    const idx = Math.min(this.fanTab.length - 2, Math.floor(t * 120));
    const fanAngle = lerp(this.fanTab[idx], this.fanTab[idx + 1], t * 120 - idx);
    const power = t > 19.02 && (t < 19.13 || t > 19.2 && t < 19.32 || t > 19.45 && t < 19.5) ? 0 : 1;
    return {
      t,
      S,
      cam,
      m,
      flash,
      beatPulse,
      neonPhase: Math.floor(Math.max(0, b)),
      doorAngle: door,
      frameSwing,
      lampSwing,
      fanAngle,
      fanSpeed: this.fanSpeed(t),
      gust,
      react: clamp(react),
      power,
      cat,
      paperOnDesk: t < CUES.PICK_PAPER,
      cupOnDesk: t < CUES.CUP_PICK || t >= CUES.CUP_DOWN,
      cupWobble: wob,
      windX: -220
    };
  }
  catAt(t) {
    const t0 = T.TWIST;
    const seat = { x: CHAIR.x + 14, y: 1294 };
    if (t < t0 + 0.02) return { x: seat.x, y: seat.y, pose: "sit", dir: -1, run: 0, alert: pulse(t, T.LIGHTNING, T.LIGHTNING + 0.7, 0.03, 0.4), vis: 1 };
    if (t < t0 + 0.25) {
      const u = (t - t0 - 0.02) / 0.23;
      return { x: seat.x, y: seat.y - 20 * Math.sin(u * Math.PI), pose: "arch", dir: 1, run: 0, alert: 1, vis: 1 };
    }
    if (t < t0 + 0.75) {
      const u = (t - t0 - 0.25) / 0.5;
      return { x: lerp(seat.x, 1300, u), y: lerp(seat.y, 1498, u) - 170 * 4 * u * (1 - u), pose: "air", dir: 1, run: 0, alert: 1, vis: 1 };
    }
    if (t < t0 + 1.2) {
      const u = (t - t0 - 0.75) / 0.45;
      return { x: lerp(1300, 1470, u), y: 1498, pose: "run", dir: 1, run: (t - t0) * 2.2, alert: 0.8, vis: 1 };
    }
    if (t < t0 + 2) return { x: 1560, y: 1450, pose: "hidden", dir: 1, run: 0, alert: 0, vis: 0 };
    return { x: 1560, y: 1442, pose: "peek", dir: 1, run: 0, alert: smooth((t - t0 - 2) / 1), vis: smooth((t - t0 - 2) / 0.6) };
  }
  cameraAt(t) {
    const ck = camTrack.sample(t).v;
    const lag = this.core(t - 0.12, false);
    const cx = lerp(ck.ax, lag.x + ck.fx, ck.follow);
    let sx = vnoise(t * 0.7) * 2.2, sy = vnoise(t * 0.6 + 4) * 2;
    for (const [te, amp, k] of SHAKES) {
      const d = t - te;
      if (d > 0 && d < 1.6) {
        const e = amp * Math.exp(-d * k);
        sx += e * Math.sin(d * 63);
        sy += e * Math.cos(d * 51);
      }
    }
    return { cx, cy: ck.cy, zoom: ck.zoom, roll: ck.roll, sx, sy };
  }
  // ------------- full frame
  render(ctx, t, S) {
    t = clamp(t, 0, T.END);
    const cam = this.cameraAt(t);
    const cat = this.catAt(t);
    const ws = this.worldState(t, S, cam, cat);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#05060f";
    ctx.fillRect(0, 0, 1080 * S, 1920 * S);
    drawBack(ctx, ws);
    const c0 = this.core(t);
    const m = ws.m;
    const lightK = 0.55 + 0.45 * Math.exp(-(((c0.x - 600) / 900) ** 2));
    const grade = (a, b) => lerp(a, b, m);
    const dim = lerp(0.84 + 0.16 * lightK, 1, m);
    const fl = ws.flash;
    const beatIdx = ws.neonPhase;
    const env = makeEnv({
      L: [-0.86, -0.5],
      mul: [grade(0.86, 1) * dim, grade(0.9, 0.95) * dim, grade(1.08, 1) * dim],
      add: [grade(2, 3) + 90 * fl, grade(6, 0) + 90 * fl, grade(18, 6) + 100 * fl],
      rim: m > 0.5 ? beatIdx % 2 ? "rgba(255,92,222,0.95)" : "rgba(80,240,255,0.95)" : null,
      rimW: 4 + 3 * ws.beatPulse,
      ow: 5.2
    });
    const hist = [this.core(t - 0.07, false), this.core(t - 0.14, false)];
    const headAt = (c) => [c.x + c.sk.headC[0], -c.sk.headC[1]];
    const h0 = headAt(c0), h1 = headAt(hist[0]), h2 = headAt(hist[1]);
    const clampv = (v, a) => clamp(v, -a, a);
    const hair = [clampv(-(h0[0] - h1[0]) * 1.5 - (h1[0] - h2[0]) * 0.7 + ws.windX * 0.01 * 0, 30), clampv(-(h0[1] - h1[1]) * 1.4 - (h1[1] - h2[1]) * 0.6 + 2 + Math.sin(t * 5) * 1.2, 30)];
    const s0 = c0.sk.spineTop, s1 = hist[0].sk.spineTop, s2 = hist[1].sk.spineTop;
    const swing = [clampv(-(c0.x + s0[0] - (hist[0].x + s1[0])) * 1.7 - (hist[0].x + s1[0] - (hist[1].x + s2[0])) * 0.8, 26), clampv((s0[1] - s1[1]) * 1.5, 18)];
    layerCam(ctx, ws, 1);
    drawGroundShadow(ctx, env, c0.sk, c0.x, GROUND_Y, lerp(0.6 + 0.4 * lightK, 1, m));
    const out = drawCharacter(ctx, env, c0.sk, { rx: c0.x, ry: GROUND_Y, face: c0.face, hands: c0.hands, hair, swing, time: t, breath: 0.5 + 0.5 * Math.sin(t * TAU4 / 3.3) });
    this.drawProps(ctx, ws, env, c0, out, t);
    for (const b of BEEPS) if (t >= b.t && t <= b.t + b.dur) {
      const [mx, my] = out.mouth;
      ctx.save();
      ctx.translate(mx, my + 4);
      ctx.rotate(-0.04);
      ctx.fillStyle = "#0a0a10";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-92, -26, 184, 52, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd400";
      ctx.font = '900 34px "Hind Siliguri", Arial, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("BEEP!", 0, 2);
      ctx.restore();
    }
    drawForeground(ctx, ws);
    this.overlay(ctx, ws, t, S);
  }
  drawProps(ctx, ws, env, c, out, t) {
    const hA = out.hand[0], hB = out.hand[1];
    const dpx = DESK.x + 62, dpy = DESK.top - 12;
    if (t >= CUES.PICK_PAPER) {
      let px = 0, py = 0, rot = 0, vis = true;
      const glide = smooth((t - CUES.PICK_PAPER) / 0.2);
      if (t < 28.2) {
        const fold = t < CUES.FOLD1 ? 0 : 0;
        void fold;
        if (t < 25.9) {
          px = hB[0];
          py = hB[1];
          rot = -0.1;
        } else {
          px = (hA[0] + hB[0]) / 2;
          py = (hA[1] + hB[1]) / 2;
          rot = 0;
        }
        px = lerp(dpx, px, glide);
        py = lerp(dpy, py, glide);
      } else if (t < CUES.TOSS) {
        px = hA[0];
        py = hA[1] - 6;
        rot = 0.15 + Math.sin(t * 9) * (t > 28.9 && t < 29.4 ? 0.12 : 0.02);
      } else {
        const u = t - CUES.TOSS;
        const x0 = RX_DESK + 150, y0 = GROUND_Y - 600, vx = -380, vy = -520, g2 = 2300;
        const floorY = GROUND_Y + 30;
        let y = y0 + vy * u + 0.5 * g2 * u * u;
        let x = x0 + vx * u;
        const tHit = (-vy + Math.sqrt(vy * vy + 2 * g2 * (floorY - y0))) / g2;
        if (u > tHit) {
          const k = u - tHit;
          const vb = -(vy + g2 * tHit) * 0.3;
          y = floorY + (vb * k + 0.5 * g2 * k * k);
          if (y > floorY || k > -2 * vb / g2) y = floorY;
          x = x0 + vx * tHit + vx * 0.15 * Math.min(k, 0.4);
        }
        px = x;
        py = y;
        rot = u < tHit ? u * 7 : 7 * tHit + 0.5 * Math.min(1, (u - tHit) * 3);
        vis = true;
      }
      if (vis) {
        const folds = (t >= CUES.FOLD1 ? 1 : 0) + (t >= CUES.FOLD2 ? 1 : 0) + (t >= CUES.FOLD3 ? 1 : 0) + (t >= CUES.FOLD4 ? 1 : 0);
        let w = 70, h = 92;
        for (let i = 0; i < folds; i++) {
          if (i % 2 === 0) h /= 2;
          else w /= 2;
        }
        const ft = [CUES.FOLD1, CUES.FOLD2, CUES.FOLD3, CUES.FOLD4].map((f) => t - f).find((d) => d >= 0 && d < 0.2);
        if (ft !== void 0) h *= 0.55 + 0.45 * smooth(ft / 0.2);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        paint(ctx, env, polyB([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]), "#f6f3ea", { sd: 6, ow: 3.5 });
        if (folds < 2 && t < 28.2) {
          ctx.strokeStyle = "#6a7aa0";
          ctx.lineWidth = 2.2;
          for (let i = 0; i < 5; i++) {
            const ww = t > CUES.WRITE0 ? Math.min(1, (t - CUES.WRITE0) / 1.5 - i * 0.15) : 0;
            if (ww > 0) {
              ctx.beginPath();
              ctx.moveTo(-w / 2 + 8, -h / 2 + 12 + i * 12);
              ctx.lineTo(-w / 2 + 8 + (w - 16) * clamp(ww), -h / 2 + 12 + i * 12 + Math.sin(i) * 1.5);
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      }
    }
    const pw = pulse(t, CUES.WRITE0 - 0.1, CUES.WRITE1 + 0.1, 0.1, 0.1);
    if (pw > 0.05) {
      ctx.save();
      ctx.globalAlpha = pw;
      paint(ctx, env, capsuleB(hA[0] - 6, hA[1] + 10, 5, hA[0] + 30, hA[1] - 36, 4), "#d24c58", { sd: 3, ow: 3 });
      ctx.restore();
    }
    if (t >= CUES.CUP_PICK && t < CUES.CUP_DOWN) {
      const g2 = smooth((t - CUES.CUP_PICK) / 0.15) * (1 - smooth((t - (CUES.CUP_DOWN - 0.12)) / 0.12));
      const cx0 = DESK.x + 170, cy0 = DESK.top;
      const tilt = pulse(t, CUES.SIP, CUES.SIP + 0.75, 0.3, 0.2) * -38;
      cup(ctx, env, lerp(cx0, hB[0] - 8, g2), lerp(cy0, hB[1] + 40, g2), 1, tilt, t, t < CUES.SIP + 0.2 || t > CUES.SIP + 0.7);
    }
    void c;
    void ws;
  }
  // ------------- screen-space overlay: grade, FX, titles, subtitles
  overlay(ctx, ws, t, S) {
    ctx.setTransform(S, 0, 0, S, 0, 0);
    const g2 = ctx.createRadialGradient(540, 960, 520, 540, 960, 1250);
    g2.addColorStop(0, "rgba(0,0,0,0)");
    g2.addColorStop(1, `rgba(4,4,18,${0.42 - ws.m * 0.12})`);
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, 1080, 1920);
    if (ws.m > 0.5) {
      const nx = ctx.createLinearGradient(0, 0, 700, 0);
      const col = ws.neonPhase % 2 ? "255,70,210" : "60,230,255";
      nx.addColorStop(0, `rgba(${col},${0.08 + 0.2 * ws.beatPulse})`);
      nx.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = nx;
      ctx.fillRect(0, 0, 1080, 1920);
    }
    if (ws.power < 0.5) {
      ctx.fillStyle = "rgba(2,4,16,0.5)";
      ctx.fillRect(0, 0, 1080, 1920);
    }
    if (ws.flash > 0.01) {
      ctx.fillStyle = `rgba(235,240,255,${0.34 * ws.flash})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
    const sl = t - (T.TWIST + 0.26);
    if (sl > 0 && sl < 0.55) {
      ctx.save();
      ctx.translate(540, 900);
      ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - sl / 0.55)})`;
      for (let i = 0; i < 46; i++) {
        const a = i / 46 * TAU4 + hash(i) * 0.1;
        const w = 0.025 + hash(i + 3) * 0.03;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - w) * 1500, Math.sin(a - w) * 1500);
        ctx.lineTo(Math.cos(a) * (480 + hash(i + 9) * 160), Math.sin(a) * (480 + hash(i + 9) * 160));
        ctx.lineTo(Math.cos(a + w) * 1500, Math.sin(a + w) * 1500);
        ctx.fill();
      }
      ctx.restore();
    }
    const rl = t - T.RUN;
    if (rl > 0.3 && rl < 1.3) {
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 16; i++) {
        const y = 200 + hash(i) * 1500;
        const x = ((hash(i + 5) * 1400 - t * 3600) % 1400 + 1400) % 1400 - 160;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 140 + hash(i) * 160, y);
        ctx.stroke();
      }
    }
    const fin = 1 - smooth(t / 0.45), fout = smooth((t - (T.END - 0.4)) / 0.4);
    if (fin > 1e-3 || fout > 1e-3) {
      ctx.fillStyle = `rgba(0,0,0,${Math.max(fin, fout)})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
    if (t >= CUES.TEXT) {
      const u = t - CUES.TEXT;
      const k = u < 0.4 ? 1 + 0.35 * Math.exp(-u * 9) * Math.cos(u * 22) : 1;
      ctx.save();
      ctx.translate(540, 360);
      ctx.scale(k, k);
      ctx.globalAlpha = smooth(u / 0.12);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.font = '900 92px "Hind Siliguri", Arial, sans-serif';
      const lines = ["Tag that fake", "emotional friend!"];
      lines.forEach((ln, i) => {
        const y = i * 108;
        ctx.strokeStyle = "#0c0a1a";
        ctx.lineWidth = 22;
        ctx.strokeText(ln, 0, y);
        ctx.fillStyle = i ? "#ffd400" : "#ffffff";
        ctx.fillText(ln, 0, y);
      });
      ctx.restore();
    }
    this.subtitles(ctx, t);
  }
  subtitles(ctx, t) {
    let sub2 = null;
    for (const b of BEEPS) if (t >= b.t - 0.05 && t <= b.t + b.dur + 0.1) sub2 = b.sub;
    if (!sub2) {
      for (const c of CLIPS) if (t >= c.start - 0.05 && t <= clipEnd(c) + 0.35) sub2 = c.sub;
    }
    if (!sub2) return;
    const lines = sub2.split("\n");
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    let fs2 = 58;
    const fam = '"Hind Siliguri", "Noto Sans Bengali", "Nirmala UI", sans-serif';
    ctx.font = `800 ${fs2}px ${fam}`;
    const widest = Math.max(...lines.map((ln) => ctx.measureText(ln.replace(/\*\*/g, "")).width));
    if (widest > 960) {
      fs2 = Math.floor(fs2 * 960 / widest);
      ctx.font = `800 ${fs2}px ${fam}`;
    }
    const y0 = 1560 - (lines.length - 1) * 34;
    lines.forEach((ln, li) => {
      const segs = ln.split("**").map((s, i) => ({ s, hi: i % 2 === 1 }));
      const w = segs.reduce((a, s) => a + ctx.measureText(s.s).width, 0);
      let x = 540 - w / 2;
      const y = y0 + li * 76;
      for (const sg of segs) {
        ctx.strokeStyle = "#0a0814";
        ctx.lineWidth = 15;
        ctx.strokeText(sg.s, x, y);
        x += ctx.measureText(sg.s).width;
      }
      x = 540 - w / 2;
      for (const sg of segs) {
        ctx.fillStyle = sg.hi ? "#ffd400" : "#ffffff";
        ctx.fillText(sg.s, x, y);
        x += ctx.measureText(sg.s).width;
      }
    });
    ctx.restore();
  }
};

// src/ep/audio.ts
var SR = 44100;
async function renderMix(voices, plan) {
  const len2 = Math.ceil((T.END + 0.5) * SR);
  const ctx = new OfflineAudioContext(2, len2, SR);
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 3.5;
  comp.attack.value = 4e-3;
  comp.release.value = 0.18;
  master.connect(comp);
  comp.connect(ctx.destination);
  const musicBus = ctx.createGain();
  musicBus.connect(master);
  const sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.9;
  sfxBus.connect(master);
  const voiceBus = ctx.createGain();
  voiceBus.gain.value = 1.2;
  voiceBus.connect(master);
  const nb = ctx.createBuffer(1, SR * 3, SR);
  {
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = hash(i * 0.731) * 2 - 1;
  }
  const ir = ctx.createBuffer(2, SR * 1.3, SR);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (hash(i * 0.37 + c * 91) * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
  }
  const reverb = ctx.createConvolver();
  reverb.buffer = ir;
  const revGain = ctx.createGain();
  revGain.gain.value = 0.22;
  reverb.connect(revGain);
  revGain.connect(master);
  const noise = (t0, dur, type, f0, f1, q, g2, dest, offset = 0) => {
    const s = ctx.createBufferSource();
    s.buffer = nb;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const a = ctx.createGain();
    a.gain.setValueAtTime(1e-4, t0);
    a.gain.exponentialRampToValueAtTime(g2, t0 + Math.min(0.01, dur * 0.2));
    a.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
    s.connect(f);
    f.connect(a);
    a.connect(dest);
    s.start(t0, offset % 2, dur + 0.05);
  };
  const tone = (t0, dur, type, f0, f1, g2, dest, atk = 5e-3, filt) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const a = ctx.createGain();
    a.gain.setValueAtTime(1e-4, t0);
    a.gain.linearRampToValueAtTime(g2, t0 + atk);
    a.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
    let last = o;
    if (filt) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = filt;
      o.connect(f);
      last = f;
    }
    last.connect(a);
    a.connect(dest);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  };
  {
    const s = ctx.createBufferSource();
    s.buffer = nb;
    s.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 900;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 7500;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.1, 0);
    g2.gain.setValueAtTime(0.1, T.TWIST);
    g2.gain.linearRampToValueAtTime(0.035, T.TWIST + 0.6);
    s.connect(hp);
    hp.connect(lp);
    lp.connect(g2);
    g2.connect(sfxBus);
    s.start(0);
  }
  const chords = [
    { n: [110, 164.81, 220, 261.63, 329.63], mel: 659.25 },
    { n: [87.31, 130.81, 174.61, 220, 261.63], mel: 698.46 },
    { n: [130.81, 196, 261.63, 329.63, 392], mel: 783.99 },
    { n: [98, 146.83, 196, 246.94, 293.66], mel: 587.33 }
  ];
  const piano = (t0, f, g2, dur = 2.2) => {
    for (const [mul, gg] of [[1, 1], [2, 0.32], [3, 0.1], [4.01, 0.05]]) tone(t0, dur / mul ** 0.35, "sine", f * mul, f * mul, g2 * gg, musicBus, 4e-3, 5200);
    noise(t0, 0.05, "bandpass", 1800, 1800, 1, g2 * 0.08, musicBus);
  };
  const eighth = 0.49;
  const barLen = eighth * 8;
  for (let bar = 0; bar * barLen < T.TWIST; bar++) {
    const ch = chords[bar % 4];
    const t0 = bar * barLen + 0.15;
    const pat = [0, 2, 3, 4, 3, 2, 3, 4];
    const vm = bar >= 5 ? 1.15 : 1;
    pat.forEach((idx, k) => {
      const tt = t0 + k * eighth;
      if (tt < T.TWIST) piano(tt, ch.n[idx], 0.11 * vm * (k === 0 ? 1.2 : 0.8));
    });
    if (t0 < T.TWIST) piano(t0, ch.n[0] / 2, 0.14, 3.4);
    if (bar >= 1 && t0 + eighth * 3 < T.TWIST) piano(t0 + eighth * 3, ch.mel, 0.1, 2.6);
    for (const idx of [0, 2, 4]) tone(t0, barLen * 0.95, "triangle", ch.n[idx] * (idx === 0 ? 1 : 1), ch.n[idx], 0.028, musicBus, 0.9, 700);
  }
  musicBus.gain.setValueAtTime(1, 0);
  musicBus.gain.setValueAtTime(1, T.TWIST - 4e-3);
  musicBus.gain.linearRampToValueAtTime(1e-4, T.TWIST + 3e-3);
  musicBus.gain.setValueAtTime(1e-4, T.PHONK - 0.02);
  musicBus.gain.setValueAtTime(1, T.PHONK - 0.01);
  for (const c of CLIPS) {
    const duck = c.tone === "sad" ? 0.55 : 0.5;
    musicBus.gain.setTargetAtTime(duck, Math.max(0, c.start - 0.05), 0.04);
    musicBus.gain.setTargetAtTime(1, c.start + c.dur + 0.05, 0.12);
  }
  musicBus.gain.cancelScheduledValues(T.TWIST - 4e-3);
  musicBus.gain.setValueAtTime(1, T.TWIST - 4e-3);
  musicBus.gain.linearRampToValueAtTime(1e-4, T.TWIST + 3e-3);
  musicBus.gain.setValueAtTime(1, T.PHONK - 0.01);
  for (const c of CLIPS) {
    if (c.start < T.PHONK - 0.5) continue;
    musicBus.gain.setTargetAtTime(0.5, c.start - 0.05, 0.04);
    musicBus.gain.setTargetAtTime(1, c.start + c.dur + 0.05, 0.12);
  }
  noise(T.LIGHTNING, 0.12, "highpass", 1200, 1200, 0.7, 0.5, sfxBus);
  noise(T.LIGHTNING + 0.05, 2.6, "lowpass", 220, 50, 0.8, 1.1, sfxBus, 0.3);
  tone(T.LIGHTNING + 0.05, 2.4, "sine", 60, 34, 0.55, sfxBus, 0.05);
  noise(13.4, 1.6, "lowpass", 160, 60, 0.8, 0.22, sfxBus, 1.1);
  {
    const t0 = T.LIGHTNING + 0.25;
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(150, t0);
    o.frequency.linearRampToValueAtTime(260, t0 + 1.2);
    o.frequency.linearRampToValueAtTime(210, t0 + 1.5);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 700;
    bp.Q.value = 6;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 17;
    const lg = ctx.createGain();
    lg.gain.value = 0.03;
    const a = ctx.createGain();
    a.gain.setValueAtTime(1e-4, t0);
    a.gain.linearRampToValueAtTime(0.07, t0 + 0.3);
    a.gain.linearRampToValueAtTime(1e-4, t0 + 1.5);
    lfo.connect(lg);
    lg.connect(a.gain);
    o.connect(bp);
    bp.connect(a);
    a.connect(sfxBus);
    o.start(t0);
    o.stop(t0 + 1.6);
    lfo.start(t0);
    lfo.stop(t0 + 1.6);
  }
  for (let s = 1; s < T.END; s++) noise(s, 0.025, "highpass", s % 2 ? 2600 : 3400, 2600, 2, 0.06, sfxBus, s * 0.37);
  {
    const t0 = T.TWIST;
    noise(t0, 0.3, "bandpass", 3200, 350, 5, 0.9, sfxBus, 0.2);
    noise(t0 + 0.28, 0.24, "bandpass", 380, 3e3, 5, 0.9, sfxBus, 0.9);
    tone(t0, 0.28, "sawtooth", 700, 120, 0.22, sfxBus, 4e-3, 2400);
    tone(t0 + 0.28, 0.2, "sawtooth", 130, 900, 0.18, sfxBus, 4e-3, 2400);
    tone(t0 + 0.05, 0.5, "sawtooth", 620, 980, 0.07, sfxBus, 0.04, 1800);
    noise(T.TWIST + 0.2, 0.35, "bandpass", 300, 3200, 1.5, 0.35, sfxBus, 1.4);
  }
  noise(T.SHADES - 0.05, 0.28, "bandpass", 2600, 500, 2, 0.12, sfxBus, 0.4);
  {
    const tl = T.SHADES + 0.2;
    tone(tl, 0.5, "sine", 2600, 2600, 0.2, sfxBus);
    tone(tl, 0.35, "sine", 3900, 3900, 0.09, sfxBus);
    noise(tl, 0.05, "highpass", 4e3, 4e3, 1, 0.2, sfxBus, 0.3);
    tone(tl + 0.1, 0.2, "sine", 2400, 2400, 0.06, sfxBus);
  }
  tone(T.TWIST + 0.75, 0.16, "sine", 120, 50, 0.3, sfxBus);
  {
    const p0 = T.PHONK;
    const sx = BEAT / 4;
    tone(p0, 1.2, "sine", 90, 38, 0.95, musicBus, 3e-3);
    noise(p0, 0.4, "lowpass", 1800, 200, 0.7, 0.5, musicBus, 0.5);
    const ws = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = i / 1023 * 2 - 1;
      curve[i] = Math.tanh(x * 3.2);
    }
    ws.curve = curve;
    ws.connect(musicBus);
    const bars = Math.ceil((T.END - p0) / (BEAT * 4));
    const bassF = [43.65, 43.65, 51.91, 38.89];
    const bassStep = [0, 6, 10, 13];
    const bassLen = [5, 3, 3, 3];
    const cb = [587.33, 587.33, 698.46, 659.25, 587.33];
    const cbStep = [0, 3, 6, 10, 12];
    for (let b = 0; b < bars; b++) {
      const bt = p0 + b * BEAT * 4;
      const alt = b % 2 === 1;
      const kicks = alt ? [0, 6, 10, 14] : [0, 6, 10];
      for (const k of kicks) {
        const t = bt + k * sx;
        if (t < T.END) {
          tone(t, 0.22, "sine", 170, 42, 0.95, musicBus, 2e-3);
          noise(t, 0.015, "highpass", 3e3, 3e3, 1, 0.12, musicBus);
        }
      }
      for (const s of [4, 12]) {
        const t = bt + s * sx;
        if (t < T.END) {
          noise(t, 0.2, "bandpass", 1900, 1500, 0.9, 0.55, musicBus);
          tone(t, 0.12, "triangle", 220, 160, 0.25, musicBus);
        }
      }
      for (let s = 0; s < 16; s++) {
        const t = bt + s * sx;
        if (t >= T.END) break;
        noise(t, 0.04, "highpass", 8500, 8500, 1, s % 4 === 2 ? 0.16 : 0.08, musicBus, s * 0.21);
        if (s >= 14 && alt) noise(t + sx / 2, 0.03, "highpass", 9e3, 9e3, 1, 0.1, musicBus, s);
      }
      bassStep.forEach((st, i) => {
        const t = bt + st * sx;
        if (t >= T.END) return;
        const o = ctx.createOscillator();
        o.type = "sine";
        const f = bassF[(i + (alt && i === 3 ? -1 : 0) + 4) % 4];
        o.frequency.setValueAtTime(f * 1.5, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
        const a = ctx.createGain();
        a.gain.setValueAtTime(1e-4, t);
        a.gain.linearRampToValueAtTime(0.7, t + 0.01);
        a.gain.setValueAtTime(0.7, t + bassLen[i] * sx - 0.04);
        a.gain.exponentialRampToValueAtTime(1e-4, t + bassLen[i] * sx);
        o.connect(a);
        a.connect(ws);
        o.start(t);
        o.stop(t + bassLen[i] * sx + 0.05);
      });
      cbStep.forEach((st, i) => {
        const t = bt + st * sx;
        if (t >= T.END) return;
        const f = cb[i] * (alt && i === 4 ? 1.19 : 1);
        for (const m of [1, 1.5]) {
          const o = ctx.createOscillator();
          o.type = "square";
          o.frequency.value = f * m;
          const bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = f * 1.4;
          bp.Q.value = 2.6;
          const a = ctx.createGain();
          a.gain.setValueAtTime(1e-4, t);
          a.gain.linearRampToValueAtTime(0.1, t + 3e-3);
          a.gain.exponentialRampToValueAtTime(1e-4, t + 0.16);
          o.connect(bp);
          bp.connect(a);
          a.connect(musicBus);
          o.start(t);
          o.stop(t + 0.2);
        }
      });
      if (!alt) for (const f of [349.23, 415.3, 523.25]) {
        for (const dt of [-6, 6]) {
          const o = ctx.createOscillator();
          o.type = "sawtooth";
          o.frequency.value = f;
          o.detune.value = dt;
          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 900;
          const a = ctx.createGain();
          const t = bt;
          a.gain.setValueAtTime(1e-4, t);
          a.gain.linearRampToValueAtTime(0.018, t + 0.3);
          a.gain.linearRampToValueAtTime(1e-4, t + BEAT * 8);
          o.connect(lp);
          lp.connect(a);
          a.connect(musicBus);
          o.start(t);
          o.stop(t + BEAT * 8 + 0.1);
        }
      }
    }
  }
  for (const c of CLIPS) {
    const buf = voices[c.key];
    if (!buf) continue;
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = c.tone === "sad" ? 90 : 70;
    const g2 = ctx.createGain();
    if (c.tone === "sad") {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 6800;
      g2.gain.value = 0.95;
      s.connect(hp);
      hp.connect(lp);
      lp.connect(g2);
      g2.connect(voiceBus);
      const w = ctx.createGain();
      w.gain.value = 0.55;
      g2.connect(w);
      w.connect(reverb);
    } else {
      const ls = ctx.createBiquadFilter();
      ls.type = "lowshelf";
      ls.frequency.value = 190;
      ls.gain.value = 5;
      const pk = ctx.createBiquadFilter();
      pk.type = "peaking";
      pk.frequency.value = 3200;
      pk.gain.value = 3.5;
      pk.Q.value = 1;
      const ws = ctx.createWaveShaper();
      const cv = new Float32Array(512);
      for (let i = 0; i < 512; i++) {
        const x = i / 511 * 2 - 1;
        cv[i] = Math.tanh(x * 1.8) / Math.tanh(1.8);
      }
      ws.curve = cv;
      g2.gain.value = 1;
      s.connect(hp);
      hp.connect(ls);
      ls.connect(pk);
      pk.connect(ws);
      ws.connect(g2);
      g2.connect(voiceBus);
      const d = ctx.createDelay(0.3);
      d.delayTime.value = 0.085;
      const dg = ctx.createGain();
      dg.gain.value = 0.14;
      g2.connect(d);
      d.connect(dg);
      dg.connect(voiceBus);
    }
    s.start(c.start);
  }
  for (const b of BEEPS) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = 1e3;
    const a = ctx.createGain();
    a.gain.setValueAtTime(1e-4, b.t);
    a.gain.linearRampToValueAtTime(0.3, b.t + 0.01);
    a.gain.setValueAtTime(0.3, b.t + b.dur - 0.02);
    a.gain.linearRampToValueAtTime(1e-4, b.t + b.dur);
    o.connect(a);
    a.connect(voiceBus);
    o.start(b.t);
    o.stop(b.t + b.dur + 0.02);
  }
  for (const s of plan.steps) {
    const g2 = s.kind === "run" ? 0.5 : s.kind === "hard" ? 0.34 : 0.2;
    noise(s.t, 0.07, "lowpass", s.kind === "run" ? 900 : 650, 220, 0.8, g2, sfxBus, s.t * 3.1);
    tone(s.t, 0.09, "sine", s.kind === "run" ? 110 : 85, 48, g2 * 0.9, sfxBus, 2e-3);
  }
  const C = plan.cues;
  for (let i = 0; i < 70; i++) {
    const t = C.WRITE0 + i / 70 * (C.WRITE1 - C.WRITE0) + hash(i) * 0.03;
    noise(t, 0.05 + hash(i + 9) * 0.04, "bandpass", 3800 + hash(i + 3) * 1500, 3200, 2, 0.05, sfxBus, i * 0.4);
  }
  for (const f of [C.FOLD1, C.FOLD2, C.FOLD3, C.FOLD4]) noise(f, 0.2, "bandpass", 2800, 1400, 1.2, 0.2, sfxBus, f * 7);
  noise(C.PICK_PAPER, 0.18, "bandpass", 3200, 1800, 1.2, 0.18, sfxBus, 2);
  tone(C.CUP_PICK, 0.08, "sine", 700, 600, 0.12, sfxBus);
  noise(C.CUP_PICK, 0.05, "highpass", 4e3, 4e3, 1, 0.1, sfxBus, 5);
  {
    const t0 = C.SIP;
    noise(t0, 0.55, "bandpass", 600, 1300, 3, 0.16, sfxBus, 3);
    noise(t0 + 0.3, 0.3, "bandpass", 1300, 700, 3, 0.1, sfxBus, 4);
    tone(t0 + 0.7, 0.18, "sine", 180, 120, 0.1, sfxBus);
  }
  tone(C.CUP_DOWN, 0.09, "sine", 520, 380, 0.16, sfxBus);
  noise(C.CUP_DOWN, 0.04, "highpass", 3500, 3500, 1, 0.12, sfxBus, 6);
  noise(C.SHRUG, 0.3, "bandpass", 500, 900, 1, 0.1, sfxBus, 8);
  noise(C.POINT, 0.22, "bandpass", 500, 2400, 1.5, 0.16, sfxBus, 9);
  noise(C.TEXT, 0.1, "bandpass", 2400, 2400, 2, 0.1, sfxBus, 1);
  tone(C.TEXT, 0.3, "sine", 1320, 1760, 0.12, sfxBus, 5e-3);
  {
    const t0 = T.SLAM;
    noise(t0, 0.35, "lowpass", 900, 90, 0.8, 1, sfxBus, 0.7);
    tone(t0, 0.5, "sine", 90, 36, 0.9, sfxBus, 2e-3);
    noise(t0 + 0.05, 0.25, "bandpass", 1800, 900, 3, 0.35, sfxBus, 4);
    for (let i = 0; i < 6; i++) tone(t0 + 0.12 + i * 0.07, 0.08, "triangle", 900 + hash(i) * 600, 700, 0.07, sfxBus);
  }
  noise(T.TWIST + 0.45, 0.18, "bandpass", 900, 1700, 1, 0.12, sfxBus, 6);
  return ctx.startRendering();
}

// src/mix.ts
var SR2 = 44100;
var g = globalThis;
g.OfflineAudioContext = import_web_audio_engine.OfflineAudioContext;
function wavFloat32(path, chans, sr) {
  const n = chans[0].length, nc = chans.length;
  const bytes = n * nc * 4;
  const b = Buffer.alloc(44 + bytes);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + bytes, 4);
  b.write("WAVE", 8);
  b.write("fmt ", 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(3, 20);
  b.writeUInt16LE(nc, 22);
  b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * nc * 4, 28);
  b.writeUInt16LE(nc * 4, 32);
  b.writeUInt16LE(32, 34);
  b.write("data", 36);
  b.writeUInt32LE(bytes, 40);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) {
    b.writeFloatLE(chans[c][i], o);
    o += 4;
  }
  fs.writeFileSync(path, b);
}
async function main() {
  const story = new Story();
  const probe = new import_web_audio_engine.OfflineAudioContext(1, 1024, SR2);
  const voices = {};
  for (const c of CLIPS) {
    const p = `build/vo/${c.key}.f32`;
    if (!fs.existsSync(p)) {
      console.log("MISSING", c.key);
      continue;
    }
    const raw = fs.readFileSync(p);
    const x = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
    const buf2 = probe.createBuffer(1, x.length, SR2);
    buf2.getChannelData(0).set(x);
    voices[c.key] = buf2;
    console.log("vo", c.key, x.length / SR2, "s  (slot", c.start, "->", c.start + c.dur, ")");
  }
  const plan = story.audioPlan();
  console.log("steps", plan.steps.length, "cues", Object.keys(plan.cues).length);
  const t0 = Date.now();
  const buf = await renderMix(voices, plan);
  console.log("mixed", buf.numberOfChannels, "ch", (buf.length / SR2).toFixed(2), "s in", ((Date.now() - t0) / 1e3).toFixed(1), "s");
  const chans = [];
  for (let i = 0; i < buf.numberOfChannels; i++) chans.push(Float32Array.from(buf.getChannelData(i)));
  wavFloat32("build/mix-raw.wav", chans, SR2);
  console.log("dur", T.END);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
