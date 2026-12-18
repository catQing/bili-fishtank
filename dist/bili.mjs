#!/usr/bin/env node
import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);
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
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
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

// node_modules/qrcode/lib/can-promise.js
var require_can_promise = __commonJS({
  "node_modules/qrcode/lib/can-promise.js"(exports, module) {
    module.exports = function() {
      return typeof Promise === "function" && Promise.prototype && Promise.prototype.then;
    };
  }
});

// node_modules/qrcode/lib/core/utils.js
var require_utils = __commonJS({
  "node_modules/qrcode/lib/core/utils.js"(exports) {
    var toSJISFunction;
    var CODEWORDS_COUNT = [
      0,
      // Not used
      26,
      44,
      70,
      100,
      134,
      172,
      196,
      242,
      292,
      346,
      404,
      466,
      532,
      581,
      655,
      733,
      815,
      901,
      991,
      1085,
      1156,
      1258,
      1364,
      1474,
      1588,
      1706,
      1828,
      1921,
      2051,
      2185,
      2323,
      2465,
      2611,
      2761,
      2876,
      3034,
      3196,
      3362,
      3532,
      3706
    ];
    exports.getSymbolSize = function getSymbolSize(version) {
      if (!version) throw new Error('"version" cannot be null or undefined');
      if (version < 1 || version > 40) throw new Error('"version" should be in range from 1 to 40');
      return version * 4 + 17;
    };
    exports.getSymbolTotalCodewords = function getSymbolTotalCodewords(version) {
      return CODEWORDS_COUNT[version];
    };
    exports.getBCHDigit = function(data) {
      let digit = 0;
      while (data !== 0) {
        digit++;
        data >>>= 1;
      }
      return digit;
    };
    exports.setToSJISFunction = function setToSJISFunction(f) {
      if (typeof f !== "function") {
        throw new Error('"toSJISFunc" is not a valid function.');
      }
      toSJISFunction = f;
    };
    exports.isKanjiModeEnabled = function() {
      return typeof toSJISFunction !== "undefined";
    };
    exports.toSJIS = function toSJIS(kanji) {
      return toSJISFunction(kanji);
    };
  }
});

// node_modules/qrcode/lib/core/error-correction-level.js
var require_error_correction_level = __commonJS({
  "node_modules/qrcode/lib/core/error-correction-level.js"(exports) {
    exports.L = { bit: 1 };
    exports.M = { bit: 0 };
    exports.Q = { bit: 3 };
    exports.H = { bit: 2 };
    function fromString(string) {
      if (typeof string !== "string") {
        throw new Error("Param is not a string");
      }
      const lcStr = string.toLowerCase();
      switch (lcStr) {
        case "l":
        case "low":
          return exports.L;
        case "m":
        case "medium":
          return exports.M;
        case "q":
        case "quartile":
          return exports.Q;
        case "h":
        case "high":
          return exports.H;
        default:
          throw new Error("Unknown EC Level: " + string);
      }
    }
    exports.isValid = function isValid2(level) {
      return level && typeof level.bit !== "undefined" && level.bit >= 0 && level.bit < 4;
    };
    exports.from = function from(value, defaultValue) {
      if (exports.isValid(value)) {
        return value;
      }
      try {
        return fromString(value);
      } catch (e) {
        return defaultValue;
      }
    };
  }
});

// node_modules/qrcode/lib/core/bit-buffer.js
var require_bit_buffer = __commonJS({
  "node_modules/qrcode/lib/core/bit-buffer.js"(exports, module) {
    function BitBuffer() {
      this.buffer = [];
      this.length = 0;
    }
    BitBuffer.prototype = {
      get: function(index) {
        const bufIndex = Math.floor(index / 8);
        return (this.buffer[bufIndex] >>> 7 - index % 8 & 1) === 1;
      },
      put: function(num, length) {
        for (let i = 0; i < length; i++) {
          this.putBit((num >>> length - i - 1 & 1) === 1);
        }
      },
      getLengthInBits: function() {
        return this.length;
      },
      putBit: function(bit) {
        const bufIndex = Math.floor(this.length / 8);
        if (this.buffer.length <= bufIndex) {
          this.buffer.push(0);
        }
        if (bit) {
          this.buffer[bufIndex] |= 128 >>> this.length % 8;
        }
        this.length++;
      }
    };
    module.exports = BitBuffer;
  }
});

// node_modules/qrcode/lib/core/bit-matrix.js
var require_bit_matrix = __commonJS({
  "node_modules/qrcode/lib/core/bit-matrix.js"(exports, module) {
    function BitMatrix(size) {
      if (!size || size < 1) {
        throw new Error("BitMatrix size must be defined and greater than 0");
      }
      this.size = size;
      this.data = new Uint8Array(size * size);
      this.reservedBit = new Uint8Array(size * size);
    }
    BitMatrix.prototype.set = function(row, col, value, reserved) {
      const index = row * this.size + col;
      this.data[index] = value;
      if (reserved) this.reservedBit[index] = true;
    };
    BitMatrix.prototype.get = function(row, col) {
      return this.data[row * this.size + col];
    };
    BitMatrix.prototype.xor = function(row, col, value) {
      this.data[row * this.size + col] ^= value;
    };
    BitMatrix.prototype.isReserved = function(row, col) {
      return this.reservedBit[row * this.size + col];
    };
    module.exports = BitMatrix;
  }
});

// node_modules/qrcode/lib/core/alignment-pattern.js
var require_alignment_pattern = __commonJS({
  "node_modules/qrcode/lib/core/alignment-pattern.js"(exports) {
    var getSymbolSize = require_utils().getSymbolSize;
    exports.getRowColCoords = function getRowColCoords(version) {
      if (version === 1) return [];
      const posCount = Math.floor(version / 7) + 2;
      const size = getSymbolSize(version);
      const intervals = size === 145 ? 26 : Math.ceil((size - 13) / (2 * posCount - 2)) * 2;
      const positions = [size - 7];
      for (let i = 1; i < posCount - 1; i++) {
        positions[i] = positions[i - 1] - intervals;
      }
      positions.push(6);
      return positions.reverse();
    };
    exports.getPositions = function getPositions(version) {
      const coords = [];
      const pos = exports.getRowColCoords(version);
      const posLength = pos.length;
      for (let i = 0; i < posLength; i++) {
        for (let j = 0; j < posLength; j++) {
          if (i === 0 && j === 0 || // top-left
          i === 0 && j === posLength - 1 || // bottom-left
          i === posLength - 1 && j === 0) {
            continue;
          }
          coords.push([pos[i], pos[j]]);
        }
      }
      return coords;
    };
  }
});

// node_modules/qrcode/lib/core/finder-pattern.js
var require_finder_pattern = __commonJS({
  "node_modules/qrcode/lib/core/finder-pattern.js"(exports) {
    var getSymbolSize = require_utils().getSymbolSize;
    var FINDER_PATTERN_SIZE = 7;
    exports.getPositions = function getPositions(version) {
      const size = getSymbolSize(version);
      return [
        // top-left
        [0, 0],
        // top-right
        [size - FINDER_PATTERN_SIZE, 0],
        // bottom-left
        [0, size - FINDER_PATTERN_SIZE]
      ];
    };
  }
});

// node_modules/qrcode/lib/core/mask-pattern.js
var require_mask_pattern = __commonJS({
  "node_modules/qrcode/lib/core/mask-pattern.js"(exports) {
    exports.Patterns = {
      PATTERN000: 0,
      PATTERN001: 1,
      PATTERN010: 2,
      PATTERN011: 3,
      PATTERN100: 4,
      PATTERN101: 5,
      PATTERN110: 6,
      PATTERN111: 7
    };
    var PenaltyScores = {
      N1: 3,
      N2: 3,
      N3: 40,
      N4: 10
    };
    exports.isValid = function isValid2(mask) {
      return mask != null && mask !== "" && !isNaN(mask) && mask >= 0 && mask <= 7;
    };
    exports.from = function from(value) {
      return exports.isValid(value) ? parseInt(value, 10) : void 0;
    };
    exports.getPenaltyN1 = function getPenaltyN1(data) {
      const size = data.size;
      let points = 0;
      let sameCountCol = 0;
      let sameCountRow = 0;
      let lastCol = null;
      let lastRow = null;
      for (let row = 0; row < size; row++) {
        sameCountCol = sameCountRow = 0;
        lastCol = lastRow = null;
        for (let col = 0; col < size; col++) {
          let module2 = data.get(row, col);
          if (module2 === lastCol) {
            sameCountCol++;
          } else {
            if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
            lastCol = module2;
            sameCountCol = 1;
          }
          module2 = data.get(col, row);
          if (module2 === lastRow) {
            sameCountRow++;
          } else {
            if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
            lastRow = module2;
            sameCountRow = 1;
          }
        }
        if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
        if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
      }
      return points;
    };
    exports.getPenaltyN2 = function getPenaltyN2(data) {
      const size = data.size;
      let points = 0;
      for (let row = 0; row < size - 1; row++) {
        for (let col = 0; col < size - 1; col++) {
          const last = data.get(row, col) + data.get(row, col + 1) + data.get(row + 1, col) + data.get(row + 1, col + 1);
          if (last === 4 || last === 0) points++;
        }
      }
      return points * PenaltyScores.N2;
    };
    exports.getPenaltyN3 = function getPenaltyN3(data) {
      const size = data.size;
      let points = 0;
      let bitsCol = 0;
      let bitsRow = 0;
      for (let row = 0; row < size; row++) {
        bitsCol = bitsRow = 0;
        for (let col = 0; col < size; col++) {
          bitsCol = bitsCol << 1 & 2047 | data.get(row, col);
          if (col >= 10 && (bitsCol === 1488 || bitsCol === 93)) points++;
          bitsRow = bitsRow << 1 & 2047 | data.get(col, row);
          if (col >= 10 && (bitsRow === 1488 || bitsRow === 93)) points++;
        }
      }
      return points * PenaltyScores.N3;
    };
    exports.getPenaltyN4 = function getPenaltyN4(data) {
      let darkCount = 0;
      const modulesCount = data.data.length;
      for (let i = 0; i < modulesCount; i++) darkCount += data.data[i];
      const k = Math.abs(Math.ceil(darkCount * 100 / modulesCount / 5) - 10);
      return k * PenaltyScores.N4;
    };
    function getMaskAt(maskPattern, i, j) {
      switch (maskPattern) {
        case exports.Patterns.PATTERN000:
          return (i + j) % 2 === 0;
        case exports.Patterns.PATTERN001:
          return i % 2 === 0;
        case exports.Patterns.PATTERN010:
          return j % 3 === 0;
        case exports.Patterns.PATTERN011:
          return (i + j) % 3 === 0;
        case exports.Patterns.PATTERN100:
          return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
        case exports.Patterns.PATTERN101:
          return i * j % 2 + i * j % 3 === 0;
        case exports.Patterns.PATTERN110:
          return (i * j % 2 + i * j % 3) % 2 === 0;
        case exports.Patterns.PATTERN111:
          return (i * j % 3 + (i + j) % 2) % 2 === 0;
        default:
          throw new Error("bad maskPattern:" + maskPattern);
      }
    }
    exports.applyMask = function applyMask(pattern, data) {
      const size = data.size;
      for (let col = 0; col < size; col++) {
        for (let row = 0; row < size; row++) {
          if (data.isReserved(row, col)) continue;
          data.xor(row, col, getMaskAt(pattern, row, col));
        }
      }
    };
    exports.getBestMask = function getBestMask(data, setupFormatFunc) {
      const numPatterns = Object.keys(exports.Patterns).length;
      let bestPattern = 0;
      let lowerPenalty = Infinity;
      for (let p = 0; p < numPatterns; p++) {
        setupFormatFunc(p);
        exports.applyMask(p, data);
        const penalty = exports.getPenaltyN1(data) + exports.getPenaltyN2(data) + exports.getPenaltyN3(data) + exports.getPenaltyN4(data);
        exports.applyMask(p, data);
        if (penalty < lowerPenalty) {
          lowerPenalty = penalty;
          bestPattern = p;
        }
      }
      return bestPattern;
    };
  }
});

// node_modules/qrcode/lib/core/error-correction-code.js
var require_error_correction_code = __commonJS({
  "node_modules/qrcode/lib/core/error-correction-code.js"(exports) {
    var ECLevel = require_error_correction_level();
    var EC_BLOCKS_TABLE = [
      // L  M  Q  H
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      2,
      2,
      1,
      2,
      2,
      4,
      1,
      2,
      4,
      4,
      2,
      4,
      4,
      4,
      2,
      4,
      6,
      5,
      2,
      4,
      6,
      6,
      2,
      5,
      8,
      8,
      4,
      5,
      8,
      8,
      4,
      5,
      8,
      11,
      4,
      8,
      10,
      11,
      4,
      9,
      12,
      16,
      4,
      9,
      16,
      16,
      6,
      10,
      12,
      18,
      6,
      10,
      17,
      16,
      6,
      11,
      16,
      19,
      6,
      13,
      18,
      21,
      7,
      14,
      21,
      25,
      8,
      16,
      20,
      25,
      8,
      17,
      23,
      25,
      9,
      17,
      23,
      34,
      9,
      18,
      25,
      30,
      10,
      20,
      27,
      32,
      12,
      21,
      29,
      35,
      12,
      23,
      34,
      37,
      12,
      25,
      34,
      40,
      13,
      26,
      35,
      42,
      14,
      28,
      38,
      45,
      15,
      29,
      40,
      48,
      16,
      31,
      43,
      51,
      17,
      33,
      45,
      54,
      18,
      35,
      48,
      57,
      19,
      37,
      51,
      60,
      19,
      38,
      53,
      63,
      20,
      40,
      56,
      66,
      21,
      43,
      59,
      70,
      22,
      45,
      62,
      74,
      24,
      47,
      65,
      77,
      25,
      49,
      68,
      81
    ];
    var EC_CODEWORDS_TABLE = [
      // L  M  Q  H
      7,
      10,
      13,
      17,
      10,
      16,
      22,
      28,
      15,
      26,
      36,
      44,
      20,
      36,
      52,
      64,
      26,
      48,
      72,
      88,
      36,
      64,
      96,
      112,
      40,
      72,
      108,
      130,
      48,
      88,
      132,
      156,
      60,
      110,
      160,
      192,
      72,
      130,
      192,
      224,
      80,
      150,
      224,
      264,
      96,
      176,
      260,
      308,
      104,
      198,
      288,
      352,
      120,
      216,
      320,
      384,
      132,
      240,
      360,
      432,
      144,
      280,
      408,
      480,
      168,
      308,
      448,
      532,
      180,
      338,
      504,
      588,
      196,
      364,
      546,
      650,
      224,
      416,
      600,
      700,
      224,
      442,
      644,
      750,
      252,
      476,
      690,
      816,
      270,
      504,
      750,
      900,
      300,
      560,
      810,
      960,
      312,
      588,
      870,
      1050,
      336,
      644,
      952,
      1110,
      360,
      700,
      1020,
      1200,
      390,
      728,
      1050,
      1260,
      420,
      784,
      1140,
      1350,
      450,
      812,
      1200,
      1440,
      480,
      868,
      1290,
      1530,
      510,
      924,
      1350,
      1620,
      540,
      980,
      1440,
      1710,
      570,
      1036,
      1530,
      1800,
      570,
      1064,
      1590,
      1890,
      600,
      1120,
      1680,
      1980,
      630,
      1204,
      1770,
      2100,
      660,
      1260,
      1860,
      2220,
      720,
      1316,
      1950,
      2310,
      750,
      1372,
      2040,
      2430
    ];
    exports.getBlocksCount = function getBlocksCount(version, errorCorrectionLevel) {
      switch (errorCorrectionLevel) {
        case ECLevel.L:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 0];
        case ECLevel.M:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 1];
        case ECLevel.Q:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 2];
        case ECLevel.H:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 3];
        default:
          return void 0;
      }
    };
    exports.getTotalCodewordsCount = function getTotalCodewordsCount(version, errorCorrectionLevel) {
      switch (errorCorrectionLevel) {
        case ECLevel.L:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 0];
        case ECLevel.M:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 1];
        case ECLevel.Q:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 2];
        case ECLevel.H:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 3];
        default:
          return void 0;
      }
    };
  }
});

// node_modules/qrcode/lib/core/galois-field.js
var require_galois_field = __commonJS({
  "node_modules/qrcode/lib/core/galois-field.js"(exports) {
    var EXP_TABLE = new Uint8Array(512);
    var LOG_TABLE = new Uint8Array(256);
    (function initTables() {
      let x = 1;
      for (let i = 0; i < 255; i++) {
        EXP_TABLE[i] = x;
        LOG_TABLE[x] = i;
        x <<= 1;
        if (x & 256) {
          x ^= 285;
        }
      }
      for (let i = 255; i < 512; i++) {
        EXP_TABLE[i] = EXP_TABLE[i - 255];
      }
    })();
    exports.log = function log(n) {
      if (n < 1) throw new Error("log(" + n + ")");
      return LOG_TABLE[n];
    };
    exports.exp = function exp(n) {
      return EXP_TABLE[n];
    };
    exports.mul = function mul(x, y) {
      if (x === 0 || y === 0) return 0;
      return EXP_TABLE[LOG_TABLE[x] + LOG_TABLE[y]];
    };
  }
});

// node_modules/qrcode/lib/core/polynomial.js
var require_polynomial = __commonJS({
  "node_modules/qrcode/lib/core/polynomial.js"(exports) {
    var GF = require_galois_field();
    exports.mul = function mul(p1, p2) {
      const coeff = new Uint8Array(p1.length + p2.length - 1);
      for (let i = 0; i < p1.length; i++) {
        for (let j = 0; j < p2.length; j++) {
          coeff[i + j] ^= GF.mul(p1[i], p2[j]);
        }
      }
      return coeff;
    };
    exports.mod = function mod(divident, divisor) {
      let result = new Uint8Array(divident);
      while (result.length - divisor.length >= 0) {
        const coeff = result[0];
        for (let i = 0; i < divisor.length; i++) {
          result[i] ^= GF.mul(divisor[i], coeff);
        }
        let offset = 0;
        while (offset < result.length && result[offset] === 0) offset++;
        result = result.slice(offset);
      }
      return result;
    };
    exports.generateECPolynomial = function generateECPolynomial(degree) {
      let poly = new Uint8Array([1]);
      for (let i = 0; i < degree; i++) {
        poly = exports.mul(poly, new Uint8Array([1, GF.exp(i)]));
      }
      return poly;
    };
  }
});

// node_modules/qrcode/lib/core/reed-solomon-encoder.js
var require_reed_solomon_encoder = __commonJS({
  "node_modules/qrcode/lib/core/reed-solomon-encoder.js"(exports, module) {
    var Polynomial = require_polynomial();
    function ReedSolomonEncoder(degree) {
      this.genPoly = void 0;
      this.degree = degree;
      if (this.degree) this.initialize(this.degree);
    }
    ReedSolomonEncoder.prototype.initialize = function initialize(degree) {
      this.degree = degree;
      this.genPoly = Polynomial.generateECPolynomial(this.degree);
    };
    ReedSolomonEncoder.prototype.encode = function encode(data) {
      if (!this.genPoly) {
        throw new Error("Encoder not initialized");
      }
      const paddedData = new Uint8Array(data.length + this.degree);
      paddedData.set(data);
      const remainder = Polynomial.mod(paddedData, this.genPoly);
      const start = this.degree - remainder.length;
      if (start > 0) {
        const buff = new Uint8Array(this.degree);
        buff.set(remainder, start);
        return buff;
      }
      return remainder;
    };
    module.exports = ReedSolomonEncoder;
  }
});

// node_modules/qrcode/lib/core/version-check.js
var require_version_check = __commonJS({
  "node_modules/qrcode/lib/core/version-check.js"(exports) {
    exports.isValid = function isValid2(version) {
      return !isNaN(version) && version >= 1 && version <= 40;
    };
  }
});

// node_modules/qrcode/lib/core/regex.js
var require_regex = __commonJS({
  "node_modules/qrcode/lib/core/regex.js"(exports) {
    var numeric = "[0-9]+";
    var alphanumeric = "[A-Z $%*+\\-./:]+";
    var kanji = "(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";
    kanji = kanji.replace(/u/g, "\\u");
    var byte = "(?:(?![A-Z0-9 $%*+\\-./:]|" + kanji + ")(?:.|[\r\n]))+";
    exports.KANJI = new RegExp(kanji, "g");
    exports.BYTE_KANJI = new RegExp("[^A-Z0-9 $%*+\\-./:]+", "g");
    exports.BYTE = new RegExp(byte, "g");
    exports.NUMERIC = new RegExp(numeric, "g");
    exports.ALPHANUMERIC = new RegExp(alphanumeric, "g");
    var TEST_KANJI = new RegExp("^" + kanji + "$");
    var TEST_NUMERIC = new RegExp("^" + numeric + "$");
    var TEST_ALPHANUMERIC = new RegExp("^[A-Z0-9 $%*+\\-./:]+$");
    exports.testKanji = function testKanji(str) {
      return TEST_KANJI.test(str);
    };
    exports.testNumeric = function testNumeric(str) {
      return TEST_NUMERIC.test(str);
    };
    exports.testAlphanumeric = function testAlphanumeric(str) {
      return TEST_ALPHANUMERIC.test(str);
    };
  }
});

// node_modules/qrcode/lib/core/mode.js
var require_mode = __commonJS({
  "node_modules/qrcode/lib/core/mode.js"(exports) {
    var VersionCheck = require_version_check();
    var Regex = require_regex();
    exports.NUMERIC = {
      id: "Numeric",
      bit: 1 << 0,
      ccBits: [10, 12, 14]
    };
    exports.ALPHANUMERIC = {
      id: "Alphanumeric",
      bit: 1 << 1,
      ccBits: [9, 11, 13]
    };
    exports.BYTE = {
      id: "Byte",
      bit: 1 << 2,
      ccBits: [8, 16, 16]
    };
    exports.KANJI = {
      id: "Kanji",
      bit: 1 << 3,
      ccBits: [8, 10, 12]
    };
    exports.MIXED = {
      bit: -1
    };
    exports.getCharCountIndicator = function getCharCountIndicator(mode, version) {
      if (!mode.ccBits) throw new Error("Invalid mode: " + mode);
      if (!VersionCheck.isValid(version)) {
        throw new Error("Invalid version: " + version);
      }
      if (version >= 1 && version < 10) return mode.ccBits[0];
      else if (version < 27) return mode.ccBits[1];
      return mode.ccBits[2];
    };
    exports.getBestModeForData = function getBestModeForData(dataStr) {
      if (Regex.testNumeric(dataStr)) return exports.NUMERIC;
      else if (Regex.testAlphanumeric(dataStr)) return exports.ALPHANUMERIC;
      else if (Regex.testKanji(dataStr)) return exports.KANJI;
      else return exports.BYTE;
    };
    exports.toString = function toString(mode) {
      if (mode && mode.id) return mode.id;
      throw new Error("Invalid mode");
    };
    exports.isValid = function isValid2(mode) {
      return mode && mode.bit && mode.ccBits;
    };
    function fromString(string) {
      if (typeof string !== "string") {
        throw new Error("Param is not a string");
      }
      const lcStr = string.toLowerCase();
      switch (lcStr) {
        case "numeric":
          return exports.NUMERIC;
        case "alphanumeric":
          return exports.ALPHANUMERIC;
        case "kanji":
          return exports.KANJI;
        case "byte":
          return exports.BYTE;
        default:
          throw new Error("Unknown mode: " + string);
      }
    }
    exports.from = function from(value, defaultValue) {
      if (exports.isValid(value)) {
        return value;
      }
      try {
        return fromString(value);
      } catch (e) {
        return defaultValue;
      }
    };
  }
});

// node_modules/qrcode/lib/core/version.js
var require_version = __commonJS({
  "node_modules/qrcode/lib/core/version.js"(exports) {
    var Utils = require_utils();
    var ECCode = require_error_correction_code();
    var ECLevel = require_error_correction_level();
    var Mode = require_mode();
    var VersionCheck = require_version_check();
    var G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
    var G18_BCH = Utils.getBCHDigit(G18);
    function getBestVersionForDataLength(mode, length, errorCorrectionLevel) {
      for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
        if (length <= exports.getCapacity(currentVersion, errorCorrectionLevel, mode)) {
          return currentVersion;
        }
      }
      return void 0;
    }
    function getReservedBitsCount(mode, version) {
      return Mode.getCharCountIndicator(mode, version) + 4;
    }
    function getTotalBitsFromDataArray(segments, version) {
      let totalBits = 0;
      segments.forEach(function(data) {
        const reservedBits = getReservedBitsCount(data.mode, version);
        totalBits += reservedBits + data.getBitsLength();
      });
      return totalBits;
    }
    function getBestVersionForMixedData(segments, errorCorrectionLevel) {
      for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
        const length = getTotalBitsFromDataArray(segments, currentVersion);
        if (length <= exports.getCapacity(currentVersion, errorCorrectionLevel, Mode.MIXED)) {
          return currentVersion;
        }
      }
      return void 0;
    }
    exports.from = function from(value, defaultValue) {
      if (VersionCheck.isValid(value)) {
        return parseInt(value, 10);
      }
      return defaultValue;
    };
    exports.getCapacity = function getCapacity(version, errorCorrectionLevel, mode) {
      if (!VersionCheck.isValid(version)) {
        throw new Error("Invalid QR Code version");
      }
      if (typeof mode === "undefined") mode = Mode.BYTE;
      const totalCodewords = Utils.getSymbolTotalCodewords(version);
      const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
      const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
      if (mode === Mode.MIXED) return dataTotalCodewordsBits;
      const usableBits = dataTotalCodewordsBits - getReservedBitsCount(mode, version);
      switch (mode) {
        case Mode.NUMERIC:
          return Math.floor(usableBits / 10 * 3);
        case Mode.ALPHANUMERIC:
          return Math.floor(usableBits / 11 * 2);
        case Mode.KANJI:
          return Math.floor(usableBits / 13);
        case Mode.BYTE:
        default:
          return Math.floor(usableBits / 8);
      }
    };
    exports.getBestVersionForData = function getBestVersionForData(data, errorCorrectionLevel) {
      let seg;
      const ecl = ECLevel.from(errorCorrectionLevel, ECLevel.M);
      if (Array.isArray(data)) {
        if (data.length > 1) {
          return getBestVersionForMixedData(data, ecl);
        }
        if (data.length === 0) {
          return 1;
        }
        seg = data[0];
      } else {
        seg = data;
      }
      return getBestVersionForDataLength(seg.mode, seg.getLength(), ecl);
    };
    exports.getEncodedBits = function getEncodedBits(version) {
      if (!VersionCheck.isValid(version) || version < 7) {
        throw new Error("Invalid QR Code version");
      }
      let d = version << 12;
      while (Utils.getBCHDigit(d) - G18_BCH >= 0) {
        d ^= G18 << Utils.getBCHDigit(d) - G18_BCH;
      }
      return version << 12 | d;
    };
  }
});

// node_modules/qrcode/lib/core/format-info.js
var require_format_info = __commonJS({
  "node_modules/qrcode/lib/core/format-info.js"(exports) {
    var Utils = require_utils();
    var G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
    var G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
    var G15_BCH = Utils.getBCHDigit(G15);
    exports.getEncodedBits = function getEncodedBits(errorCorrectionLevel, mask) {
      const data = errorCorrectionLevel.bit << 3 | mask;
      let d = data << 10;
      while (Utils.getBCHDigit(d) - G15_BCH >= 0) {
        d ^= G15 << Utils.getBCHDigit(d) - G15_BCH;
      }
      return (data << 10 | d) ^ G15_MASK;
    };
  }
});

// node_modules/qrcode/lib/core/numeric-data.js
var require_numeric_data = __commonJS({
  "node_modules/qrcode/lib/core/numeric-data.js"(exports, module) {
    var Mode = require_mode();
    function NumericData(data) {
      this.mode = Mode.NUMERIC;
      this.data = data.toString();
    }
    NumericData.getBitsLength = function getBitsLength(length) {
      return 10 * Math.floor(length / 3) + (length % 3 ? length % 3 * 3 + 1 : 0);
    };
    NumericData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    NumericData.prototype.getBitsLength = function getBitsLength() {
      return NumericData.getBitsLength(this.data.length);
    };
    NumericData.prototype.write = function write(bitBuffer) {
      let i, group, value;
      for (i = 0; i + 3 <= this.data.length; i += 3) {
        group = this.data.substr(i, 3);
        value = parseInt(group, 10);
        bitBuffer.put(value, 10);
      }
      const remainingNum = this.data.length - i;
      if (remainingNum > 0) {
        group = this.data.substr(i);
        value = parseInt(group, 10);
        bitBuffer.put(value, remainingNum * 3 + 1);
      }
    };
    module.exports = NumericData;
  }
});

// node_modules/qrcode/lib/core/alphanumeric-data.js
var require_alphanumeric_data = __commonJS({
  "node_modules/qrcode/lib/core/alphanumeric-data.js"(exports, module) {
    var Mode = require_mode();
    var ALPHA_NUM_CHARS = [
      "0",
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "A",
      "B",
      "C",
      "D",
      "E",
      "F",
      "G",
      "H",
      "I",
      "J",
      "K",
      "L",
      "M",
      "N",
      "O",
      "P",
      "Q",
      "R",
      "S",
      "T",
      "U",
      "V",
      "W",
      "X",
      "Y",
      "Z",
      " ",
      "$",
      "%",
      "*",
      "+",
      "-",
      ".",
      "/",
      ":"
    ];
    function AlphanumericData(data) {
      this.mode = Mode.ALPHANUMERIC;
      this.data = data;
    }
    AlphanumericData.getBitsLength = function getBitsLength(length) {
      return 11 * Math.floor(length / 2) + 6 * (length % 2);
    };
    AlphanumericData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    AlphanumericData.prototype.getBitsLength = function getBitsLength() {
      return AlphanumericData.getBitsLength(this.data.length);
    };
    AlphanumericData.prototype.write = function write(bitBuffer) {
      let i;
      for (i = 0; i + 2 <= this.data.length; i += 2) {
        let value = ALPHA_NUM_CHARS.indexOf(this.data[i]) * 45;
        value += ALPHA_NUM_CHARS.indexOf(this.data[i + 1]);
        bitBuffer.put(value, 11);
      }
      if (this.data.length % 2) {
        bitBuffer.put(ALPHA_NUM_CHARS.indexOf(this.data[i]), 6);
      }
    };
    module.exports = AlphanumericData;
  }
});

// node_modules/qrcode/lib/core/byte-data.js
var require_byte_data = __commonJS({
  "node_modules/qrcode/lib/core/byte-data.js"(exports, module) {
    var Mode = require_mode();
    function ByteData(data) {
      this.mode = Mode.BYTE;
      if (typeof data === "string") {
        this.data = new TextEncoder().encode(data);
      } else {
        this.data = new Uint8Array(data);
      }
    }
    ByteData.getBitsLength = function getBitsLength(length) {
      return length * 8;
    };
    ByteData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    ByteData.prototype.getBitsLength = function getBitsLength() {
      return ByteData.getBitsLength(this.data.length);
    };
    ByteData.prototype.write = function(bitBuffer) {
      for (let i = 0, l = this.data.length; i < l; i++) {
        bitBuffer.put(this.data[i], 8);
      }
    };
    module.exports = ByteData;
  }
});

// node_modules/qrcode/lib/core/kanji-data.js
var require_kanji_data = __commonJS({
  "node_modules/qrcode/lib/core/kanji-data.js"(exports, module) {
    var Mode = require_mode();
    var Utils = require_utils();
    function KanjiData(data) {
      this.mode = Mode.KANJI;
      this.data = data;
    }
    KanjiData.getBitsLength = function getBitsLength(length) {
      return length * 13;
    };
    KanjiData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    KanjiData.prototype.getBitsLength = function getBitsLength() {
      return KanjiData.getBitsLength(this.data.length);
    };
    KanjiData.prototype.write = function(bitBuffer) {
      let i;
      for (i = 0; i < this.data.length; i++) {
        let value = Utils.toSJIS(this.data[i]);
        if (value >= 33088 && value <= 40956) {
          value -= 33088;
        } else if (value >= 57408 && value <= 60351) {
          value -= 49472;
        } else {
          throw new Error(
            "Invalid SJIS character: " + this.data[i] + "\nMake sure your charset is UTF-8"
          );
        }
        value = (value >>> 8 & 255) * 192 + (value & 255);
        bitBuffer.put(value, 13);
      }
    };
    module.exports = KanjiData;
  }
});

// node_modules/dijkstrajs/dijkstra.js
var require_dijkstra = __commonJS({
  "node_modules/dijkstrajs/dijkstra.js"(exports, module) {
    "use strict";
    var dijkstra = {
      single_source_shortest_paths: function(graph, s, d) {
        var predecessors = {};
        var costs = {};
        costs[s] = 0;
        var open = dijkstra.PriorityQueue.make();
        open.push(s, 0);
        var closest, u, v, cost_of_s_to_u, adjacent_nodes, cost_of_e, cost_of_s_to_u_plus_cost_of_e, cost_of_s_to_v, first_visit;
        while (!open.empty()) {
          closest = open.pop();
          u = closest.value;
          cost_of_s_to_u = closest.cost;
          adjacent_nodes = graph[u] || {};
          for (v in adjacent_nodes) {
            if (adjacent_nodes.hasOwnProperty(v)) {
              cost_of_e = adjacent_nodes[v];
              cost_of_s_to_u_plus_cost_of_e = cost_of_s_to_u + cost_of_e;
              cost_of_s_to_v = costs[v];
              first_visit = typeof costs[v] === "undefined";
              if (first_visit || cost_of_s_to_v > cost_of_s_to_u_plus_cost_of_e) {
                costs[v] = cost_of_s_to_u_plus_cost_of_e;
                open.push(v, cost_of_s_to_u_plus_cost_of_e);
                predecessors[v] = u;
              }
            }
          }
        }
        if (typeof d !== "undefined" && typeof costs[d] === "undefined") {
          var msg = ["Could not find a path from ", s, " to ", d, "."].join("");
          throw new Error(msg);
        }
        return predecessors;
      },
      extract_shortest_path_from_predecessor_list: function(predecessors, d) {
        var nodes = [];
        var u = d;
        var predecessor;
        while (u) {
          nodes.push(u);
          predecessor = predecessors[u];
          u = predecessors[u];
        }
        nodes.reverse();
        return nodes;
      },
      find_path: function(graph, s, d) {
        var predecessors = dijkstra.single_source_shortest_paths(graph, s, d);
        return dijkstra.extract_shortest_path_from_predecessor_list(
          predecessors,
          d
        );
      },
      /**
       * A very naive priority queue implementation.
       */
      PriorityQueue: {
        make: function(opts) {
          var T = dijkstra.PriorityQueue, t = {}, key;
          opts = opts || {};
          for (key in T) {
            if (T.hasOwnProperty(key)) {
              t[key] = T[key];
            }
          }
          t.queue = [];
          t.sorter = opts.sorter || T.default_sorter;
          return t;
        },
        default_sorter: function(a, b) {
          return a.cost - b.cost;
        },
        /**
         * Add a new item to the queue and ensure the highest priority element
         * is at the front of the queue.
         */
        push: function(value, cost) {
          var item = { value, cost };
          this.queue.push(item);
          this.queue.sort(this.sorter);
        },
        /**
         * Return the highest priority element in the queue.
         */
        pop: function() {
          return this.queue.shift();
        },
        empty: function() {
          return this.queue.length === 0;
        }
      }
    };
    if (typeof module !== "undefined") {
      module.exports = dijkstra;
    }
  }
});

// node_modules/qrcode/lib/core/segments.js
var require_segments = __commonJS({
  "node_modules/qrcode/lib/core/segments.js"(exports) {
    var Mode = require_mode();
    var NumericData = require_numeric_data();
    var AlphanumericData = require_alphanumeric_data();
    var ByteData = require_byte_data();
    var KanjiData = require_kanji_data();
    var Regex = require_regex();
    var Utils = require_utils();
    var dijkstra = require_dijkstra();
    function getStringByteLength(str) {
      return unescape(encodeURIComponent(str)).length;
    }
    function getSegments(regex, mode, str) {
      const segments = [];
      let result;
      while ((result = regex.exec(str)) !== null) {
        segments.push({
          data: result[0],
          index: result.index,
          mode,
          length: result[0].length
        });
      }
      return segments;
    }
    function getSegmentsFromString(dataStr) {
      const numSegs = getSegments(Regex.NUMERIC, Mode.NUMERIC, dataStr);
      const alphaNumSegs = getSegments(Regex.ALPHANUMERIC, Mode.ALPHANUMERIC, dataStr);
      let byteSegs;
      let kanjiSegs;
      if (Utils.isKanjiModeEnabled()) {
        byteSegs = getSegments(Regex.BYTE, Mode.BYTE, dataStr);
        kanjiSegs = getSegments(Regex.KANJI, Mode.KANJI, dataStr);
      } else {
        byteSegs = getSegments(Regex.BYTE_KANJI, Mode.BYTE, dataStr);
        kanjiSegs = [];
      }
      const segs = numSegs.concat(alphaNumSegs, byteSegs, kanjiSegs);
      return segs.sort(function(s1, s2) {
        return s1.index - s2.index;
      }).map(function(obj) {
        return {
          data: obj.data,
          mode: obj.mode,
          length: obj.length
        };
      });
    }
    function getSegmentBitsLength(length, mode) {
      switch (mode) {
        case Mode.NUMERIC:
          return NumericData.getBitsLength(length);
        case Mode.ALPHANUMERIC:
          return AlphanumericData.getBitsLength(length);
        case Mode.KANJI:
          return KanjiData.getBitsLength(length);
        case Mode.BYTE:
          return ByteData.getBitsLength(length);
      }
    }
    function mergeSegments(segs) {
      return segs.reduce(function(acc, curr) {
        const prevSeg = acc.length - 1 >= 0 ? acc[acc.length - 1] : null;
        if (prevSeg && prevSeg.mode === curr.mode) {
          acc[acc.length - 1].data += curr.data;
          return acc;
        }
        acc.push(curr);
        return acc;
      }, []);
    }
    function buildNodes(segs) {
      const nodes = [];
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        switch (seg.mode) {
          case Mode.NUMERIC:
            nodes.push([
              seg,
              { data: seg.data, mode: Mode.ALPHANUMERIC, length: seg.length },
              { data: seg.data, mode: Mode.BYTE, length: seg.length }
            ]);
            break;
          case Mode.ALPHANUMERIC:
            nodes.push([
              seg,
              { data: seg.data, mode: Mode.BYTE, length: seg.length }
            ]);
            break;
          case Mode.KANJI:
            nodes.push([
              seg,
              { data: seg.data, mode: Mode.BYTE, length: getStringByteLength(seg.data) }
            ]);
            break;
          case Mode.BYTE:
            nodes.push([
              { data: seg.data, mode: Mode.BYTE, length: getStringByteLength(seg.data) }
            ]);
        }
      }
      return nodes;
    }
    function buildGraph(nodes, version) {
      const table = {};
      const graph = { start: {} };
      let prevNodeIds = ["start"];
      for (let i = 0; i < nodes.length; i++) {
        const nodeGroup = nodes[i];
        const currentNodeIds = [];
        for (let j = 0; j < nodeGroup.length; j++) {
          const node = nodeGroup[j];
          const key = "" + i + j;
          currentNodeIds.push(key);
          table[key] = { node, lastCount: 0 };
          graph[key] = {};
          for (let n = 0; n < prevNodeIds.length; n++) {
            const prevNodeId = prevNodeIds[n];
            if (table[prevNodeId] && table[prevNodeId].node.mode === node.mode) {
              graph[prevNodeId][key] = getSegmentBitsLength(table[prevNodeId].lastCount + node.length, node.mode) - getSegmentBitsLength(table[prevNodeId].lastCount, node.mode);
              table[prevNodeId].lastCount += node.length;
            } else {
              if (table[prevNodeId]) table[prevNodeId].lastCount = node.length;
              graph[prevNodeId][key] = getSegmentBitsLength(node.length, node.mode) + 4 + Mode.getCharCountIndicator(node.mode, version);
            }
          }
        }
        prevNodeIds = currentNodeIds;
      }
      for (let n = 0; n < prevNodeIds.length; n++) {
        graph[prevNodeIds[n]].end = 0;
      }
      return { map: graph, table };
    }
    function buildSingleSegment(data, modesHint) {
      let mode;
      const bestMode = Mode.getBestModeForData(data);
      mode = Mode.from(modesHint, bestMode);
      if (mode !== Mode.BYTE && mode.bit < bestMode.bit) {
        throw new Error('"' + data + '" cannot be encoded with mode ' + Mode.toString(mode) + ".\n Suggested mode is: " + Mode.toString(bestMode));
      }
      if (mode === Mode.KANJI && !Utils.isKanjiModeEnabled()) {
        mode = Mode.BYTE;
      }
      switch (mode) {
        case Mode.NUMERIC:
          return new NumericData(data);
        case Mode.ALPHANUMERIC:
          return new AlphanumericData(data);
        case Mode.KANJI:
          return new KanjiData(data);
        case Mode.BYTE:
          return new ByteData(data);
      }
    }
    exports.fromArray = function fromArray(array) {
      return array.reduce(function(acc, seg) {
        if (typeof seg === "string") {
          acc.push(buildSingleSegment(seg, null));
        } else if (seg.data) {
          acc.push(buildSingleSegment(seg.data, seg.mode));
        }
        return acc;
      }, []);
    };
    exports.fromString = function fromString(data, version) {
      const segs = getSegmentsFromString(data, Utils.isKanjiModeEnabled());
      const nodes = buildNodes(segs);
      const graph = buildGraph(nodes, version);
      const path5 = dijkstra.find_path(graph.map, "start", "end");
      const optimizedSegs = [];
      for (let i = 1; i < path5.length - 1; i++) {
        optimizedSegs.push(graph.table[path5[i]].node);
      }
      return exports.fromArray(mergeSegments(optimizedSegs));
    };
    exports.rawSplit = function rawSplit(data) {
      return exports.fromArray(
        getSegmentsFromString(data, Utils.isKanjiModeEnabled())
      );
    };
  }
});

// node_modules/qrcode/lib/core/qrcode.js
var require_qrcode = __commonJS({
  "node_modules/qrcode/lib/core/qrcode.js"(exports) {
    var Utils = require_utils();
    var ECLevel = require_error_correction_level();
    var BitBuffer = require_bit_buffer();
    var BitMatrix = require_bit_matrix();
    var AlignmentPattern = require_alignment_pattern();
    var FinderPattern = require_finder_pattern();
    var MaskPattern = require_mask_pattern();
    var ECCode = require_error_correction_code();
    var ReedSolomonEncoder = require_reed_solomon_encoder();
    var Version = require_version();
    var FormatInfo = require_format_info();
    var Mode = require_mode();
    var Segments = require_segments();
    function setupFinderPattern(matrix, version) {
      const size = matrix.size;
      const pos = FinderPattern.getPositions(version);
      for (let i = 0; i < pos.length; i++) {
        const row = pos[i][0];
        const col = pos[i][1];
        for (let r = -1; r <= 7; r++) {
          if (row + r <= -1 || size <= row + r) continue;
          for (let c = -1; c <= 7; c++) {
            if (col + c <= -1 || size <= col + c) continue;
            if (r >= 0 && r <= 6 && (c === 0 || c === 6) || c >= 0 && c <= 6 && (r === 0 || r === 6) || r >= 2 && r <= 4 && c >= 2 && c <= 4) {
              matrix.set(row + r, col + c, true, true);
            } else {
              matrix.set(row + r, col + c, false, true);
            }
          }
        }
      }
    }
    function setupTimingPattern(matrix) {
      const size = matrix.size;
      for (let r = 8; r < size - 8; r++) {
        const value = r % 2 === 0;
        matrix.set(r, 6, value, true);
        matrix.set(6, r, value, true);
      }
    }
    function setupAlignmentPattern(matrix, version) {
      const pos = AlignmentPattern.getPositions(version);
      for (let i = 0; i < pos.length; i++) {
        const row = pos[i][0];
        const col = pos[i][1];
        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            if (r === -2 || r === 2 || c === -2 || c === 2 || r === 0 && c === 0) {
              matrix.set(row + r, col + c, true, true);
            } else {
              matrix.set(row + r, col + c, false, true);
            }
          }
        }
      }
    }
    function setupVersionInfo(matrix, version) {
      const size = matrix.size;
      const bits = Version.getEncodedBits(version);
      let row, col, mod;
      for (let i = 0; i < 18; i++) {
        row = Math.floor(i / 3);
        col = i % 3 + size - 8 - 3;
        mod = (bits >> i & 1) === 1;
        matrix.set(row, col, mod, true);
        matrix.set(col, row, mod, true);
      }
    }
    function setupFormatInfo(matrix, errorCorrectionLevel, maskPattern) {
      const size = matrix.size;
      const bits = FormatInfo.getEncodedBits(errorCorrectionLevel, maskPattern);
      let i, mod;
      for (i = 0; i < 15; i++) {
        mod = (bits >> i & 1) === 1;
        if (i < 6) {
          matrix.set(i, 8, mod, true);
        } else if (i < 8) {
          matrix.set(i + 1, 8, mod, true);
        } else {
          matrix.set(size - 15 + i, 8, mod, true);
        }
        if (i < 8) {
          matrix.set(8, size - i - 1, mod, true);
        } else if (i < 9) {
          matrix.set(8, 15 - i - 1 + 1, mod, true);
        } else {
          matrix.set(8, 15 - i - 1, mod, true);
        }
      }
      matrix.set(size - 8, 8, 1, true);
    }
    function setupData(matrix, data) {
      const size = matrix.size;
      let inc = -1;
      let row = size - 1;
      let bitIndex = 7;
      let byteIndex = 0;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        while (true) {
          for (let c = 0; c < 2; c++) {
            if (!matrix.isReserved(row, col - c)) {
              let dark = false;
              if (byteIndex < data.length) {
                dark = (data[byteIndex] >>> bitIndex & 1) === 1;
              }
              matrix.set(row, col - c, dark);
              bitIndex--;
              if (bitIndex === -1) {
                byteIndex++;
                bitIndex = 7;
              }
            }
          }
          row += inc;
          if (row < 0 || size <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    }
    function createData(version, errorCorrectionLevel, segments) {
      const buffer = new BitBuffer();
      segments.forEach(function(data) {
        buffer.put(data.mode.bit, 4);
        buffer.put(data.getLength(), Mode.getCharCountIndicator(data.mode, version));
        data.write(buffer);
      });
      const totalCodewords = Utils.getSymbolTotalCodewords(version);
      const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
      const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
      if (buffer.getLengthInBits() + 4 <= dataTotalCodewordsBits) {
        buffer.put(0, 4);
      }
      while (buffer.getLengthInBits() % 8 !== 0) {
        buffer.putBit(0);
      }
      const remainingByte = (dataTotalCodewordsBits - buffer.getLengthInBits()) / 8;
      for (let i = 0; i < remainingByte; i++) {
        buffer.put(i % 2 ? 17 : 236, 8);
      }
      return createCodewords(buffer, version, errorCorrectionLevel);
    }
    function createCodewords(bitBuffer, version, errorCorrectionLevel) {
      const totalCodewords = Utils.getSymbolTotalCodewords(version);
      const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
      const dataTotalCodewords = totalCodewords - ecTotalCodewords;
      const ecTotalBlocks = ECCode.getBlocksCount(version, errorCorrectionLevel);
      const blocksInGroup2 = totalCodewords % ecTotalBlocks;
      const blocksInGroup1 = ecTotalBlocks - blocksInGroup2;
      const totalCodewordsInGroup1 = Math.floor(totalCodewords / ecTotalBlocks);
      const dataCodewordsInGroup1 = Math.floor(dataTotalCodewords / ecTotalBlocks);
      const dataCodewordsInGroup2 = dataCodewordsInGroup1 + 1;
      const ecCount = totalCodewordsInGroup1 - dataCodewordsInGroup1;
      const rs = new ReedSolomonEncoder(ecCount);
      let offset = 0;
      const dcData = new Array(ecTotalBlocks);
      const ecData = new Array(ecTotalBlocks);
      let maxDataSize = 0;
      const buffer = new Uint8Array(bitBuffer.buffer);
      for (let b = 0; b < ecTotalBlocks; b++) {
        const dataSize = b < blocksInGroup1 ? dataCodewordsInGroup1 : dataCodewordsInGroup2;
        dcData[b] = buffer.slice(offset, offset + dataSize);
        ecData[b] = rs.encode(dcData[b]);
        offset += dataSize;
        maxDataSize = Math.max(maxDataSize, dataSize);
      }
      const data = new Uint8Array(totalCodewords);
      let index = 0;
      let i, r;
      for (i = 0; i < maxDataSize; i++) {
        for (r = 0; r < ecTotalBlocks; r++) {
          if (i < dcData[r].length) {
            data[index++] = dcData[r][i];
          }
        }
      }
      for (i = 0; i < ecCount; i++) {
        for (r = 0; r < ecTotalBlocks; r++) {
          data[index++] = ecData[r][i];
        }
      }
      return data;
    }
    function createSymbol(data, version, errorCorrectionLevel, maskPattern) {
      let segments;
      if (Array.isArray(data)) {
        segments = Segments.fromArray(data);
      } else if (typeof data === "string") {
        let estimatedVersion = version;
        if (!estimatedVersion) {
          const rawSegments = Segments.rawSplit(data);
          estimatedVersion = Version.getBestVersionForData(rawSegments, errorCorrectionLevel);
        }
        segments = Segments.fromString(data, estimatedVersion || 40);
      } else {
        throw new Error("Invalid data");
      }
      const bestVersion = Version.getBestVersionForData(segments, errorCorrectionLevel);
      if (!bestVersion) {
        throw new Error("The amount of data is too big to be stored in a QR Code");
      }
      if (!version) {
        version = bestVersion;
      } else if (version < bestVersion) {
        throw new Error(
          "\nThe chosen QR Code version cannot contain this amount of data.\nMinimum version required to store current data is: " + bestVersion + ".\n"
        );
      }
      const dataBits = createData(version, errorCorrectionLevel, segments);
      const moduleCount = Utils.getSymbolSize(version);
      const modules = new BitMatrix(moduleCount);
      setupFinderPattern(modules, version);
      setupTimingPattern(modules);
      setupAlignmentPattern(modules, version);
      setupFormatInfo(modules, errorCorrectionLevel, 0);
      if (version >= 7) {
        setupVersionInfo(modules, version);
      }
      setupData(modules, dataBits);
      if (isNaN(maskPattern)) {
        maskPattern = MaskPattern.getBestMask(
          modules,
          setupFormatInfo.bind(null, modules, errorCorrectionLevel)
        );
      }
      MaskPattern.applyMask(maskPattern, modules);
      setupFormatInfo(modules, errorCorrectionLevel, maskPattern);
      return {
        modules,
        version,
        errorCorrectionLevel,
        maskPattern,
        segments
      };
    }
    exports.create = function create(data, options) {
      if (typeof data === "undefined" || data === "") {
        throw new Error("No input text");
      }
      let errorCorrectionLevel = ECLevel.M;
      let version;
      let mask;
      if (typeof options !== "undefined") {
        errorCorrectionLevel = ECLevel.from(options.errorCorrectionLevel, ECLevel.M);
        version = Version.from(options.version);
        mask = MaskPattern.from(options.maskPattern);
        if (options.toSJISFunc) {
          Utils.setToSJISFunction(options.toSJISFunc);
        }
      }
      return createSymbol(data, version, errorCorrectionLevel, mask);
    };
  }
});

// node_modules/pngjs/lib/chunkstream.js
var require_chunkstream = __commonJS({
  "node_modules/pngjs/lib/chunkstream.js"(exports, module) {
    "use strict";
    var util2 = __require("util");
    var Stream = __require("stream");
    var ChunkStream = module.exports = function() {
      Stream.call(this);
      this._buffers = [];
      this._buffered = 0;
      this._reads = [];
      this._paused = false;
      this._encoding = "utf8";
      this.writable = true;
    };
    util2.inherits(ChunkStream, Stream);
    ChunkStream.prototype.read = function(length, callback) {
      this._reads.push({
        length: Math.abs(length),
        // if length < 0 then at most this length
        allowLess: length < 0,
        func: callback
      });
      process.nextTick(
        function() {
          this._process();
          if (this._paused && this._reads && this._reads.length > 0) {
            this._paused = false;
            this.emit("drain");
          }
        }.bind(this)
      );
    };
    ChunkStream.prototype.write = function(data, encoding) {
      if (!this.writable) {
        this.emit("error", new Error("Stream not writable"));
        return false;
      }
      let dataBuffer;
      if (Buffer.isBuffer(data)) {
        dataBuffer = data;
      } else {
        dataBuffer = Buffer.from(data, encoding || this._encoding);
      }
      this._buffers.push(dataBuffer);
      this._buffered += dataBuffer.length;
      this._process();
      if (this._reads && this._reads.length === 0) {
        this._paused = true;
      }
      return this.writable && !this._paused;
    };
    ChunkStream.prototype.end = function(data, encoding) {
      if (data) {
        this.write(data, encoding);
      }
      this.writable = false;
      if (!this._buffers) {
        return;
      }
      if (this._buffers.length === 0) {
        this._end();
      } else {
        this._buffers.push(null);
        this._process();
      }
    };
    ChunkStream.prototype.destroySoon = ChunkStream.prototype.end;
    ChunkStream.prototype._end = function() {
      if (this._reads.length > 0) {
        this.emit("error", new Error("Unexpected end of input"));
      }
      this.destroy();
    };
    ChunkStream.prototype.destroy = function() {
      if (!this._buffers) {
        return;
      }
      this.writable = false;
      this._reads = null;
      this._buffers = null;
      this.emit("close");
    };
    ChunkStream.prototype._processReadAllowingLess = function(read) {
      this._reads.shift();
      let smallerBuf = this._buffers[0];
      if (smallerBuf.length > read.length) {
        this._buffered -= read.length;
        this._buffers[0] = smallerBuf.slice(read.length);
        read.func.call(this, smallerBuf.slice(0, read.length));
      } else {
        this._buffered -= smallerBuf.length;
        this._buffers.shift();
        read.func.call(this, smallerBuf);
      }
    };
    ChunkStream.prototype._processRead = function(read) {
      this._reads.shift();
      let pos = 0;
      let count = 0;
      let data = Buffer.alloc(read.length);
      while (pos < read.length) {
        let buf = this._buffers[count++];
        let len = Math.min(buf.length, read.length - pos);
        buf.copy(data, pos, 0, len);
        pos += len;
        if (len !== buf.length) {
          this._buffers[--count] = buf.slice(len);
        }
      }
      if (count > 0) {
        this._buffers.splice(0, count);
      }
      this._buffered -= read.length;
      read.func.call(this, data);
    };
    ChunkStream.prototype._process = function() {
      try {
        while (this._buffered > 0 && this._reads && this._reads.length > 0) {
          let read = this._reads[0];
          if (read.allowLess) {
            this._processReadAllowingLess(read);
          } else if (this._buffered >= read.length) {
            this._processRead(read);
          } else {
            break;
          }
        }
        if (this._buffers && !this.writable) {
          this._end();
        }
      } catch (ex) {
        this.emit("error", ex);
      }
    };
  }
});

// node_modules/pngjs/lib/interlace.js
var require_interlace = __commonJS({
  "node_modules/pngjs/lib/interlace.js"(exports) {
    "use strict";
    var imagePasses = [
      {
        // pass 1 - 1px
        x: [0],
        y: [0]
      },
      {
        // pass 2 - 1px
        x: [4],
        y: [0]
      },
      {
        // pass 3 - 2px
        x: [0, 4],
        y: [4]
      },
      {
        // pass 4 - 4px
        x: [2, 6],
        y: [0, 4]
      },
      {
        // pass 5 - 8px
        x: [0, 2, 4, 6],
        y: [2, 6]
      },
      {
        // pass 6 - 16px
        x: [1, 3, 5, 7],
        y: [0, 2, 4, 6]
      },
      {
        // pass 7 - 32px
        x: [0, 1, 2, 3, 4, 5, 6, 7],
        y: [1, 3, 5, 7]
      }
    ];
    exports.getImagePasses = function(width, height) {
      let images = [];
      let xLeftOver = width % 8;
      let yLeftOver = height % 8;
      let xRepeats = (width - xLeftOver) / 8;
      let yRepeats = (height - yLeftOver) / 8;
      for (let i = 0; i < imagePasses.length; i++) {
        let pass = imagePasses[i];
        let passWidth = xRepeats * pass.x.length;
        let passHeight = yRepeats * pass.y.length;
        for (let j = 0; j < pass.x.length; j++) {
          if (pass.x[j] < xLeftOver) {
            passWidth++;
          } else {
            break;
          }
        }
        for (let j = 0; j < pass.y.length; j++) {
          if (pass.y[j] < yLeftOver) {
            passHeight++;
          } else {
            break;
          }
        }
        if (passWidth > 0 && passHeight > 0) {
          images.push({ width: passWidth, height: passHeight, index: i });
        }
      }
      return images;
    };
    exports.getInterlaceIterator = function(width) {
      return function(x, y, pass) {
        let outerXLeftOver = x % imagePasses[pass].x.length;
        let outerX = (x - outerXLeftOver) / imagePasses[pass].x.length * 8 + imagePasses[pass].x[outerXLeftOver];
        let outerYLeftOver = y % imagePasses[pass].y.length;
        let outerY = (y - outerYLeftOver) / imagePasses[pass].y.length * 8 + imagePasses[pass].y[outerYLeftOver];
        return outerX * 4 + outerY * width * 4;
      };
    };
  }
});

// node_modules/pngjs/lib/paeth-predictor.js
var require_paeth_predictor = __commonJS({
  "node_modules/pngjs/lib/paeth-predictor.js"(exports, module) {
    "use strict";
    module.exports = function paethPredictor(left, above, upLeft) {
      let paeth = left + above - upLeft;
      let pLeft = Math.abs(paeth - left);
      let pAbove = Math.abs(paeth - above);
      let pUpLeft = Math.abs(paeth - upLeft);
      if (pLeft <= pAbove && pLeft <= pUpLeft) {
        return left;
      }
      if (pAbove <= pUpLeft) {
        return above;
      }
      return upLeft;
    };
  }
});

// node_modules/pngjs/lib/filter-parse.js
var require_filter_parse = __commonJS({
  "node_modules/pngjs/lib/filter-parse.js"(exports, module) {
    "use strict";
    var interlaceUtils = require_interlace();
    var paethPredictor = require_paeth_predictor();
    function getByteWidth(width, bpp, depth) {
      let byteWidth = width * bpp;
      if (depth !== 8) {
        byteWidth = Math.ceil(byteWidth / (8 / depth));
      }
      return byteWidth;
    }
    var Filter = module.exports = function(bitmapInfo, dependencies) {
      let width = bitmapInfo.width;
      let height = bitmapInfo.height;
      let interlace = bitmapInfo.interlace;
      let bpp = bitmapInfo.bpp;
      let depth = bitmapInfo.depth;
      this.read = dependencies.read;
      this.write = dependencies.write;
      this.complete = dependencies.complete;
      this._imageIndex = 0;
      this._images = [];
      if (interlace) {
        let passes = interlaceUtils.getImagePasses(width, height);
        for (let i = 0; i < passes.length; i++) {
          this._images.push({
            byteWidth: getByteWidth(passes[i].width, bpp, depth),
            height: passes[i].height,
            lineIndex: 0
          });
        }
      } else {
        this._images.push({
          byteWidth: getByteWidth(width, bpp, depth),
          height,
          lineIndex: 0
        });
      }
      if (depth === 8) {
        this._xComparison = bpp;
      } else if (depth === 16) {
        this._xComparison = bpp * 2;
      } else {
        this._xComparison = 1;
      }
    };
    Filter.prototype.start = function() {
      this.read(
        this._images[this._imageIndex].byteWidth + 1,
        this._reverseFilterLine.bind(this)
      );
    };
    Filter.prototype._unFilterType1 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f1Left = x > xBiggerThan ? unfilteredLine[x - xComparison] : 0;
        unfilteredLine[x] = rawByte + f1Left;
      }
    };
    Filter.prototype._unFilterType2 = function(rawData, unfilteredLine, byteWidth) {
      let lastLine = this._lastLine;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f2Up = lastLine ? lastLine[x] : 0;
        unfilteredLine[x] = rawByte + f2Up;
      }
    };
    Filter.prototype._unFilterType3 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      let lastLine = this._lastLine;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f3Up = lastLine ? lastLine[x] : 0;
        let f3Left = x > xBiggerThan ? unfilteredLine[x - xComparison] : 0;
        let f3Add = Math.floor((f3Left + f3Up) / 2);
        unfilteredLine[x] = rawByte + f3Add;
      }
    };
    Filter.prototype._unFilterType4 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      let lastLine = this._lastLine;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f4Up = lastLine ? lastLine[x] : 0;
        let f4Left = x > xBiggerThan ? unfilteredLine[x - xComparison] : 0;
        let f4UpLeft = x > xBiggerThan && lastLine ? lastLine[x - xComparison] : 0;
        let f4Add = paethPredictor(f4Left, f4Up, f4UpLeft);
        unfilteredLine[x] = rawByte + f4Add;
      }
    };
    Filter.prototype._reverseFilterLine = function(rawData) {
      let filter = rawData[0];
      let unfilteredLine;
      let currentImage = this._images[this._imageIndex];
      let byteWidth = currentImage.byteWidth;
      if (filter === 0) {
        unfilteredLine = rawData.slice(1, byteWidth + 1);
      } else {
        unfilteredLine = Buffer.alloc(byteWidth);
        switch (filter) {
          case 1:
            this._unFilterType1(rawData, unfilteredLine, byteWidth);
            break;
          case 2:
            this._unFilterType2(rawData, unfilteredLine, byteWidth);
            break;
          case 3:
            this._unFilterType3(rawData, unfilteredLine, byteWidth);
            break;
          case 4:
            this._unFilterType4(rawData, unfilteredLine, byteWidth);
            break;
          default:
            throw new Error("Unrecognised filter type - " + filter);
        }
      }
      this.write(unfilteredLine);
      currentImage.lineIndex++;
      if (currentImage.lineIndex >= currentImage.height) {
        this._lastLine = null;
        this._imageIndex++;
        currentImage = this._images[this._imageIndex];
      } else {
        this._lastLine = unfilteredLine;
      }
      if (currentImage) {
        this.read(currentImage.byteWidth + 1, this._reverseFilterLine.bind(this));
      } else {
        this._lastLine = null;
        this.complete();
      }
    };
  }
});

// node_modules/pngjs/lib/filter-parse-async.js
var require_filter_parse_async = __commonJS({
  "node_modules/pngjs/lib/filter-parse-async.js"(exports, module) {
    "use strict";
    var util2 = __require("util");
    var ChunkStream = require_chunkstream();
    var Filter = require_filter_parse();
    var FilterAsync = module.exports = function(bitmapInfo) {
      ChunkStream.call(this);
      let buffers = [];
      let that = this;
      this._filter = new Filter(bitmapInfo, {
        read: this.read.bind(this),
        write: function(buffer) {
          buffers.push(buffer);
        },
        complete: function() {
          that.emit("complete", Buffer.concat(buffers));
        }
      });
      this._filter.start();
    };
    util2.inherits(FilterAsync, ChunkStream);
  }
});

// node_modules/pngjs/lib/constants.js
var require_constants = __commonJS({
  "node_modules/pngjs/lib/constants.js"(exports, module) {
    "use strict";
    module.exports = {
      PNG_SIGNATURE: [137, 80, 78, 71, 13, 10, 26, 10],
      TYPE_IHDR: 1229472850,
      TYPE_IEND: 1229278788,
      TYPE_IDAT: 1229209940,
      TYPE_PLTE: 1347179589,
      TYPE_tRNS: 1951551059,
      // eslint-disable-line camelcase
      TYPE_gAMA: 1732332865,
      // eslint-disable-line camelcase
      // color-type bits
      COLORTYPE_GRAYSCALE: 0,
      COLORTYPE_PALETTE: 1,
      COLORTYPE_COLOR: 2,
      COLORTYPE_ALPHA: 4,
      // e.g. grayscale and alpha
      // color-type combinations
      COLORTYPE_PALETTE_COLOR: 3,
      COLORTYPE_COLOR_ALPHA: 6,
      COLORTYPE_TO_BPP_MAP: {
        0: 1,
        2: 3,
        3: 1,
        4: 2,
        6: 4
      },
      GAMMA_DIVISION: 1e5
    };
  }
});

// node_modules/pngjs/lib/crc.js
var require_crc = __commonJS({
  "node_modules/pngjs/lib/crc.js"(exports, module) {
    "use strict";
    var crcTable = [];
    (function() {
      for (let i = 0; i < 256; i++) {
        let currentCrc = i;
        for (let j = 0; j < 8; j++) {
          if (currentCrc & 1) {
            currentCrc = 3988292384 ^ currentCrc >>> 1;
          } else {
            currentCrc = currentCrc >>> 1;
          }
        }
        crcTable[i] = currentCrc;
      }
    })();
    var CrcCalculator = module.exports = function() {
      this._crc = -1;
    };
    CrcCalculator.prototype.write = function(data) {
      for (let i = 0; i < data.length; i++) {
        this._crc = crcTable[(this._crc ^ data[i]) & 255] ^ this._crc >>> 8;
      }
      return true;
    };
    CrcCalculator.prototype.crc32 = function() {
      return this._crc ^ -1;
    };
    CrcCalculator.crc32 = function(buf) {
      let crc = -1;
      for (let i = 0; i < buf.length; i++) {
        crc = crcTable[(crc ^ buf[i]) & 255] ^ crc >>> 8;
      }
      return crc ^ -1;
    };
  }
});

// node_modules/pngjs/lib/parser.js
var require_parser = __commonJS({
  "node_modules/pngjs/lib/parser.js"(exports, module) {
    "use strict";
    var constants = require_constants();
    var CrcCalculator = require_crc();
    var Parser = module.exports = function(options, dependencies) {
      this._options = options;
      options.checkCRC = options.checkCRC !== false;
      this._hasIHDR = false;
      this._hasIEND = false;
      this._emittedHeadersFinished = false;
      this._palette = [];
      this._colorType = 0;
      this._chunks = {};
      this._chunks[constants.TYPE_IHDR] = this._handleIHDR.bind(this);
      this._chunks[constants.TYPE_IEND] = this._handleIEND.bind(this);
      this._chunks[constants.TYPE_IDAT] = this._handleIDAT.bind(this);
      this._chunks[constants.TYPE_PLTE] = this._handlePLTE.bind(this);
      this._chunks[constants.TYPE_tRNS] = this._handleTRNS.bind(this);
      this._chunks[constants.TYPE_gAMA] = this._handleGAMA.bind(this);
      this.read = dependencies.read;
      this.error = dependencies.error;
      this.metadata = dependencies.metadata;
      this.gamma = dependencies.gamma;
      this.transColor = dependencies.transColor;
      this.palette = dependencies.palette;
      this.parsed = dependencies.parsed;
      this.inflateData = dependencies.inflateData;
      this.finished = dependencies.finished;
      this.simpleTransparency = dependencies.simpleTransparency;
      this.headersFinished = dependencies.headersFinished || function() {
      };
    };
    Parser.prototype.start = function() {
      this.read(constants.PNG_SIGNATURE.length, this._parseSignature.bind(this));
    };
    Parser.prototype._parseSignature = function(data) {
      let signature = constants.PNG_SIGNATURE;
      for (let i = 0; i < signature.length; i++) {
        if (data[i] !== signature[i]) {
          this.error(new Error("Invalid file signature"));
          return;
        }
      }
      this.read(8, this._parseChunkBegin.bind(this));
    };
    Parser.prototype._parseChunkBegin = function(data) {
      let length = data.readUInt32BE(0);
      let type = data.readUInt32BE(4);
      let name = "";
      for (let i = 4; i < 8; i++) {
        name += String.fromCharCode(data[i]);
      }
      let ancillary = Boolean(data[4] & 32);
      if (!this._hasIHDR && type !== constants.TYPE_IHDR) {
        this.error(new Error("Expected IHDR on beggining"));
        return;
      }
      this._crc = new CrcCalculator();
      this._crc.write(Buffer.from(name));
      if (this._chunks[type]) {
        return this._chunks[type](length);
      }
      if (!ancillary) {
        this.error(new Error("Unsupported critical chunk type " + name));
        return;
      }
      this.read(length + 4, this._skipChunk.bind(this));
    };
    Parser.prototype._skipChunk = function() {
      this.read(8, this._parseChunkBegin.bind(this));
    };
    Parser.prototype._handleChunkEnd = function() {
      this.read(4, this._parseChunkEnd.bind(this));
    };
    Parser.prototype._parseChunkEnd = function(data) {
      let fileCrc = data.readInt32BE(0);
      let calcCrc = this._crc.crc32();
      if (this._options.checkCRC && calcCrc !== fileCrc) {
        this.error(new Error("Crc error - " + fileCrc + " - " + calcCrc));
        return;
      }
      if (!this._hasIEND) {
        this.read(8, this._parseChunkBegin.bind(this));
      }
    };
    Parser.prototype._handleIHDR = function(length) {
      this.read(length, this._parseIHDR.bind(this));
    };
    Parser.prototype._parseIHDR = function(data) {
      this._crc.write(data);
      let width = data.readUInt32BE(0);
      let height = data.readUInt32BE(4);
      let depth = data[8];
      let colorType = data[9];
      let compr = data[10];
      let filter = data[11];
      let interlace = data[12];
      if (depth !== 8 && depth !== 4 && depth !== 2 && depth !== 1 && depth !== 16) {
        this.error(new Error("Unsupported bit depth " + depth));
        return;
      }
      if (!(colorType in constants.COLORTYPE_TO_BPP_MAP)) {
        this.error(new Error("Unsupported color type"));
        return;
      }
      if (compr !== 0) {
        this.error(new Error("Unsupported compression method"));
        return;
      }
      if (filter !== 0) {
        this.error(new Error("Unsupported filter method"));
        return;
      }
      if (interlace !== 0 && interlace !== 1) {
        this.error(new Error("Unsupported interlace method"));
        return;
      }
      this._colorType = colorType;
      let bpp = constants.COLORTYPE_TO_BPP_MAP[this._colorType];
      this._hasIHDR = true;
      this.metadata({
        width,
        height,
        depth,
        interlace: Boolean(interlace),
        palette: Boolean(colorType & constants.COLORTYPE_PALETTE),
        color: Boolean(colorType & constants.COLORTYPE_COLOR),
        alpha: Boolean(colorType & constants.COLORTYPE_ALPHA),
        bpp,
        colorType
      });
      this._handleChunkEnd();
    };
    Parser.prototype._handlePLTE = function(length) {
      this.read(length, this._parsePLTE.bind(this));
    };
    Parser.prototype._parsePLTE = function(data) {
      this._crc.write(data);
      let entries = Math.floor(data.length / 3);
      for (let i = 0; i < entries; i++) {
        this._palette.push([data[i * 3], data[i * 3 + 1], data[i * 3 + 2], 255]);
      }
      this.palette(this._palette);
      this._handleChunkEnd();
    };
    Parser.prototype._handleTRNS = function(length) {
      this.simpleTransparency();
      this.read(length, this._parseTRNS.bind(this));
    };
    Parser.prototype._parseTRNS = function(data) {
      this._crc.write(data);
      if (this._colorType === constants.COLORTYPE_PALETTE_COLOR) {
        if (this._palette.length === 0) {
          this.error(new Error("Transparency chunk must be after palette"));
          return;
        }
        if (data.length > this._palette.length) {
          this.error(new Error("More transparent colors than palette size"));
          return;
        }
        for (let i = 0; i < data.length; i++) {
          this._palette[i][3] = data[i];
        }
        this.palette(this._palette);
      }
      if (this._colorType === constants.COLORTYPE_GRAYSCALE) {
        this.transColor([data.readUInt16BE(0)]);
      }
      if (this._colorType === constants.COLORTYPE_COLOR) {
        this.transColor([
          data.readUInt16BE(0),
          data.readUInt16BE(2),
          data.readUInt16BE(4)
        ]);
      }
      this._handleChunkEnd();
    };
    Parser.prototype._handleGAMA = function(length) {
      this.read(length, this._parseGAMA.bind(this));
    };
    Parser.prototype._parseGAMA = function(data) {
      this._crc.write(data);
      this.gamma(data.readUInt32BE(0) / constants.GAMMA_DIVISION);
      this._handleChunkEnd();
    };
    Parser.prototype._handleIDAT = function(length) {
      if (!this._emittedHeadersFinished) {
        this._emittedHeadersFinished = true;
        this.headersFinished();
      }
      this.read(-length, this._parseIDAT.bind(this, length));
    };
    Parser.prototype._parseIDAT = function(length, data) {
      this._crc.write(data);
      if (this._colorType === constants.COLORTYPE_PALETTE_COLOR && this._palette.length === 0) {
        throw new Error("Expected palette not found");
      }
      this.inflateData(data);
      let leftOverLength = length - data.length;
      if (leftOverLength > 0) {
        this._handleIDAT(leftOverLength);
      } else {
        this._handleChunkEnd();
      }
    };
    Parser.prototype._handleIEND = function(length) {
      this.read(length, this._parseIEND.bind(this));
    };
    Parser.prototype._parseIEND = function(data) {
      this._crc.write(data);
      this._hasIEND = true;
      this._handleChunkEnd();
      if (this.finished) {
        this.finished();
      }
    };
  }
});

// node_modules/pngjs/lib/bitmapper.js
var require_bitmapper = __commonJS({
  "node_modules/pngjs/lib/bitmapper.js"(exports) {
    "use strict";
    var interlaceUtils = require_interlace();
    var pixelBppMapper = [
      // 0 - dummy entry
      function() {
      },
      // 1 - L
      // 0: 0, 1: 0, 2: 0, 3: 0xff
      function(pxData, data, pxPos, rawPos) {
        if (rawPos === data.length) {
          throw new Error("Ran out of data");
        }
        let pixel = data[rawPos];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = 255;
      },
      // 2 - LA
      // 0: 0, 1: 0, 2: 0, 3: 1
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 1 >= data.length) {
          throw new Error("Ran out of data");
        }
        let pixel = data[rawPos];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = data[rawPos + 1];
      },
      // 3 - RGB
      // 0: 0, 1: 1, 2: 2, 3: 0xff
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 2 >= data.length) {
          throw new Error("Ran out of data");
        }
        pxData[pxPos] = data[rawPos];
        pxData[pxPos + 1] = data[rawPos + 1];
        pxData[pxPos + 2] = data[rawPos + 2];
        pxData[pxPos + 3] = 255;
      },
      // 4 - RGBA
      // 0: 0, 1: 1, 2: 2, 3: 3
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 3 >= data.length) {
          throw new Error("Ran out of data");
        }
        pxData[pxPos] = data[rawPos];
        pxData[pxPos + 1] = data[rawPos + 1];
        pxData[pxPos + 2] = data[rawPos + 2];
        pxData[pxPos + 3] = data[rawPos + 3];
      }
    ];
    var pixelBppCustomMapper = [
      // 0 - dummy entry
      function() {
      },
      // 1 - L
      // 0: 0, 1: 0, 2: 0, 3: 0xff
      function(pxData, pixelData, pxPos, maxBit) {
        let pixel = pixelData[0];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = maxBit;
      },
      // 2 - LA
      // 0: 0, 1: 0, 2: 0, 3: 1
      function(pxData, pixelData, pxPos) {
        let pixel = pixelData[0];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = pixelData[1];
      },
      // 3 - RGB
      // 0: 0, 1: 1, 2: 2, 3: 0xff
      function(pxData, pixelData, pxPos, maxBit) {
        pxData[pxPos] = pixelData[0];
        pxData[pxPos + 1] = pixelData[1];
        pxData[pxPos + 2] = pixelData[2];
        pxData[pxPos + 3] = maxBit;
      },
      // 4 - RGBA
      // 0: 0, 1: 1, 2: 2, 3: 3
      function(pxData, pixelData, pxPos) {
        pxData[pxPos] = pixelData[0];
        pxData[pxPos + 1] = pixelData[1];
        pxData[pxPos + 2] = pixelData[2];
        pxData[pxPos + 3] = pixelData[3];
      }
    ];
    function bitRetriever(data, depth) {
      let leftOver = [];
      let i = 0;
      function split() {
        if (i === data.length) {
          throw new Error("Ran out of data");
        }
        let byte = data[i];
        i++;
        let byte8, byte7, byte6, byte5, byte4, byte3, byte2, byte1;
        switch (depth) {
          default:
            throw new Error("unrecognised depth");
          case 16:
            byte2 = data[i];
            i++;
            leftOver.push((byte << 8) + byte2);
            break;
          case 4:
            byte2 = byte & 15;
            byte1 = byte >> 4;
            leftOver.push(byte1, byte2);
            break;
          case 2:
            byte4 = byte & 3;
            byte3 = byte >> 2 & 3;
            byte2 = byte >> 4 & 3;
            byte1 = byte >> 6 & 3;
            leftOver.push(byte1, byte2, byte3, byte4);
            break;
          case 1:
            byte8 = byte & 1;
            byte7 = byte >> 1 & 1;
            byte6 = byte >> 2 & 1;
            byte5 = byte >> 3 & 1;
            byte4 = byte >> 4 & 1;
            byte3 = byte >> 5 & 1;
            byte2 = byte >> 6 & 1;
            byte1 = byte >> 7 & 1;
            leftOver.push(byte1, byte2, byte3, byte4, byte5, byte6, byte7, byte8);
            break;
        }
      }
      return {
        get: function(count) {
          while (leftOver.length < count) {
            split();
          }
          let returner = leftOver.slice(0, count);
          leftOver = leftOver.slice(count);
          return returner;
        },
        resetAfterLine: function() {
          leftOver.length = 0;
        },
        end: function() {
          if (i !== data.length) {
            throw new Error("extra data found");
          }
        }
      };
    }
    function mapImage8Bit(image, pxData, getPxPos, bpp, data, rawPos) {
      let imageWidth = image.width;
      let imageHeight = image.height;
      let imagePass = image.index;
      for (let y = 0; y < imageHeight; y++) {
        for (let x = 0; x < imageWidth; x++) {
          let pxPos = getPxPos(x, y, imagePass);
          pixelBppMapper[bpp](pxData, data, pxPos, rawPos);
          rawPos += bpp;
        }
      }
      return rawPos;
    }
    function mapImageCustomBit(image, pxData, getPxPos, bpp, bits, maxBit) {
      let imageWidth = image.width;
      let imageHeight = image.height;
      let imagePass = image.index;
      for (let y = 0; y < imageHeight; y++) {
        for (let x = 0; x < imageWidth; x++) {
          let pixelData = bits.get(bpp);
          let pxPos = getPxPos(x, y, imagePass);
          pixelBppCustomMapper[bpp](pxData, pixelData, pxPos, maxBit);
        }
        bits.resetAfterLine();
      }
    }
    exports.dataToBitMap = function(data, bitmapInfo) {
      let width = bitmapInfo.width;
      let height = bitmapInfo.height;
      let depth = bitmapInfo.depth;
      let bpp = bitmapInfo.bpp;
      let interlace = bitmapInfo.interlace;
      let bits;
      if (depth !== 8) {
        bits = bitRetriever(data, depth);
      }
      let pxData;
      if (depth <= 8) {
        pxData = Buffer.alloc(width * height * 4);
      } else {
        pxData = new Uint16Array(width * height * 4);
      }
      let maxBit = Math.pow(2, depth) - 1;
      let rawPos = 0;
      let images;
      let getPxPos;
      if (interlace) {
        images = interlaceUtils.getImagePasses(width, height);
        getPxPos = interlaceUtils.getInterlaceIterator(width, height);
      } else {
        let nonInterlacedPxPos = 0;
        getPxPos = function() {
          let returner = nonInterlacedPxPos;
          nonInterlacedPxPos += 4;
          return returner;
        };
        images = [{ width, height }];
      }
      for (let imageIndex = 0; imageIndex < images.length; imageIndex++) {
        if (depth === 8) {
          rawPos = mapImage8Bit(
            images[imageIndex],
            pxData,
            getPxPos,
            bpp,
            data,
            rawPos
          );
        } else {
          mapImageCustomBit(
            images[imageIndex],
            pxData,
            getPxPos,
            bpp,
            bits,
            maxBit
          );
        }
      }
      if (depth === 8) {
        if (rawPos !== data.length) {
          throw new Error("extra data found");
        }
      } else {
        bits.end();
      }
      return pxData;
    };
  }
});

// node_modules/pngjs/lib/format-normaliser.js
var require_format_normaliser = __commonJS({
  "node_modules/pngjs/lib/format-normaliser.js"(exports, module) {
    "use strict";
    function dePalette(indata, outdata, width, height, palette) {
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let color = palette[indata[pxPos]];
          if (!color) {
            throw new Error("index " + indata[pxPos] + " not in palette");
          }
          for (let i = 0; i < 4; i++) {
            outdata[pxPos + i] = color[i];
          }
          pxPos += 4;
        }
      }
    }
    function replaceTransparentColor(indata, outdata, width, height, transColor) {
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let makeTrans = false;
          if (transColor.length === 1) {
            if (transColor[0] === indata[pxPos]) {
              makeTrans = true;
            }
          } else if (transColor[0] === indata[pxPos] && transColor[1] === indata[pxPos + 1] && transColor[2] === indata[pxPos + 2]) {
            makeTrans = true;
          }
          if (makeTrans) {
            for (let i = 0; i < 4; i++) {
              outdata[pxPos + i] = 0;
            }
          }
          pxPos += 4;
        }
      }
    }
    function scaleDepth(indata, outdata, width, height, depth) {
      let maxOutSample = 255;
      let maxInSample = Math.pow(2, depth) - 1;
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          for (let i = 0; i < 4; i++) {
            outdata[pxPos + i] = Math.floor(
              indata[pxPos + i] * maxOutSample / maxInSample + 0.5
            );
          }
          pxPos += 4;
        }
      }
    }
    module.exports = function(indata, imageData) {
      let depth = imageData.depth;
      let width = imageData.width;
      let height = imageData.height;
      let colorType = imageData.colorType;
      let transColor = imageData.transColor;
      let palette = imageData.palette;
      let outdata = indata;
      if (colorType === 3) {
        dePalette(indata, outdata, width, height, palette);
      } else {
        if (transColor) {
          replaceTransparentColor(indata, outdata, width, height, transColor);
        }
        if (depth !== 8) {
          if (depth === 16) {
            outdata = Buffer.alloc(width * height * 4);
          }
          scaleDepth(indata, outdata, width, height, depth);
        }
      }
      return outdata;
    };
  }
});

// node_modules/pngjs/lib/parser-async.js
var require_parser_async = __commonJS({
  "node_modules/pngjs/lib/parser-async.js"(exports, module) {
    "use strict";
    var util2 = __require("util");
    var zlib = __require("zlib");
    var ChunkStream = require_chunkstream();
    var FilterAsync = require_filter_parse_async();
    var Parser = require_parser();
    var bitmapper = require_bitmapper();
    var formatNormaliser = require_format_normaliser();
    var ParserAsync = module.exports = function(options) {
      ChunkStream.call(this);
      this._parser = new Parser(options, {
        read: this.read.bind(this),
        error: this._handleError.bind(this),
        metadata: this._handleMetaData.bind(this),
        gamma: this.emit.bind(this, "gamma"),
        palette: this._handlePalette.bind(this),
        transColor: this._handleTransColor.bind(this),
        finished: this._finished.bind(this),
        inflateData: this._inflateData.bind(this),
        simpleTransparency: this._simpleTransparency.bind(this),
        headersFinished: this._headersFinished.bind(this)
      });
      this._options = options;
      this.writable = true;
      this._parser.start();
    };
    util2.inherits(ParserAsync, ChunkStream);
    ParserAsync.prototype._handleError = function(err) {
      this.emit("error", err);
      this.writable = false;
      this.destroy();
      if (this._inflate && this._inflate.destroy) {
        this._inflate.destroy();
      }
      if (this._filter) {
        this._filter.destroy();
        this._filter.on("error", function() {
        });
      }
      this.errord = true;
    };
    ParserAsync.prototype._inflateData = function(data) {
      if (!this._inflate) {
        if (this._bitmapInfo.interlace) {
          this._inflate = zlib.createInflate();
          this._inflate.on("error", this.emit.bind(this, "error"));
          this._filter.on("complete", this._complete.bind(this));
          this._inflate.pipe(this._filter);
        } else {
          let rowSize = (this._bitmapInfo.width * this._bitmapInfo.bpp * this._bitmapInfo.depth + 7 >> 3) + 1;
          let imageSize = rowSize * this._bitmapInfo.height;
          let chunkSize = Math.max(imageSize, zlib.Z_MIN_CHUNK);
          this._inflate = zlib.createInflate({ chunkSize });
          let leftToInflate = imageSize;
          let emitError = this.emit.bind(this, "error");
          this._inflate.on("error", function(err) {
            if (!leftToInflate) {
              return;
            }
            emitError(err);
          });
          this._filter.on("complete", this._complete.bind(this));
          let filterWrite = this._filter.write.bind(this._filter);
          this._inflate.on("data", function(chunk) {
            if (!leftToInflate) {
              return;
            }
            if (chunk.length > leftToInflate) {
              chunk = chunk.slice(0, leftToInflate);
            }
            leftToInflate -= chunk.length;
            filterWrite(chunk);
          });
          this._inflate.on("end", this._filter.end.bind(this._filter));
        }
      }
      this._inflate.write(data);
    };
    ParserAsync.prototype._handleMetaData = function(metaData) {
      this._metaData = metaData;
      this._bitmapInfo = Object.create(metaData);
      this._filter = new FilterAsync(this._bitmapInfo);
    };
    ParserAsync.prototype._handleTransColor = function(transColor) {
      this._bitmapInfo.transColor = transColor;
    };
    ParserAsync.prototype._handlePalette = function(palette) {
      this._bitmapInfo.palette = palette;
    };
    ParserAsync.prototype._simpleTransparency = function() {
      this._metaData.alpha = true;
    };
    ParserAsync.prototype._headersFinished = function() {
      this.emit("metadata", this._metaData);
    };
    ParserAsync.prototype._finished = function() {
      if (this.errord) {
        return;
      }
      if (!this._inflate) {
        this.emit("error", "No Inflate block");
      } else {
        this._inflate.end();
      }
    };
    ParserAsync.prototype._complete = function(filteredData) {
      if (this.errord) {
        return;
      }
      let normalisedBitmapData;
      try {
        let bitmapData = bitmapper.dataToBitMap(filteredData, this._bitmapInfo);
        normalisedBitmapData = formatNormaliser(bitmapData, this._bitmapInfo);
        bitmapData = null;
      } catch (ex) {
        this._handleError(ex);
        return;
      }
      this.emit("parsed", normalisedBitmapData);
    };
  }
});

// node_modules/pngjs/lib/bitpacker.js
var require_bitpacker = __commonJS({
  "node_modules/pngjs/lib/bitpacker.js"(exports, module) {
    "use strict";
    var constants = require_constants();
    module.exports = function(dataIn, width, height, options) {
      let outHasAlpha = [constants.COLORTYPE_COLOR_ALPHA, constants.COLORTYPE_ALPHA].indexOf(
        options.colorType
      ) !== -1;
      if (options.colorType === options.inputColorType) {
        let bigEndian = (function() {
          let buffer = new ArrayBuffer(2);
          new DataView(buffer).setInt16(
            0,
            256,
            true
            /* littleEndian */
          );
          return new Int16Array(buffer)[0] !== 256;
        })();
        if (options.bitDepth === 8 || options.bitDepth === 16 && bigEndian) {
          return dataIn;
        }
      }
      let data = options.bitDepth !== 16 ? dataIn : new Uint16Array(dataIn.buffer);
      let maxValue = 255;
      let inBpp = constants.COLORTYPE_TO_BPP_MAP[options.inputColorType];
      if (inBpp === 4 && !options.inputHasAlpha) {
        inBpp = 3;
      }
      let outBpp = constants.COLORTYPE_TO_BPP_MAP[options.colorType];
      if (options.bitDepth === 16) {
        maxValue = 65535;
        outBpp *= 2;
      }
      let outData = Buffer.alloc(width * height * outBpp);
      let inIndex = 0;
      let outIndex = 0;
      let bgColor = options.bgColor || {};
      if (bgColor.red === void 0) {
        bgColor.red = maxValue;
      }
      if (bgColor.green === void 0) {
        bgColor.green = maxValue;
      }
      if (bgColor.blue === void 0) {
        bgColor.blue = maxValue;
      }
      function getRGBA() {
        let red;
        let green;
        let blue;
        let alpha = maxValue;
        switch (options.inputColorType) {
          case constants.COLORTYPE_COLOR_ALPHA:
            alpha = data[inIndex + 3];
            red = data[inIndex];
            green = data[inIndex + 1];
            blue = data[inIndex + 2];
            break;
          case constants.COLORTYPE_COLOR:
            red = data[inIndex];
            green = data[inIndex + 1];
            blue = data[inIndex + 2];
            break;
          case constants.COLORTYPE_ALPHA:
            alpha = data[inIndex + 1];
            red = data[inIndex];
            green = red;
            blue = red;
            break;
          case constants.COLORTYPE_GRAYSCALE:
            red = data[inIndex];
            green = red;
            blue = red;
            break;
          default:
            throw new Error(
              "input color type:" + options.inputColorType + " is not supported at present"
            );
        }
        if (options.inputHasAlpha) {
          if (!outHasAlpha) {
            alpha /= maxValue;
            red = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.red + alpha * red), 0),
              maxValue
            );
            green = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.green + alpha * green), 0),
              maxValue
            );
            blue = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.blue + alpha * blue), 0),
              maxValue
            );
          }
        }
        return { red, green, blue, alpha };
      }
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let rgba = getRGBA(data, inIndex);
          switch (options.colorType) {
            case constants.COLORTYPE_COLOR_ALPHA:
            case constants.COLORTYPE_COLOR:
              if (options.bitDepth === 8) {
                outData[outIndex] = rgba.red;
                outData[outIndex + 1] = rgba.green;
                outData[outIndex + 2] = rgba.blue;
                if (outHasAlpha) {
                  outData[outIndex + 3] = rgba.alpha;
                }
              } else {
                outData.writeUInt16BE(rgba.red, outIndex);
                outData.writeUInt16BE(rgba.green, outIndex + 2);
                outData.writeUInt16BE(rgba.blue, outIndex + 4);
                if (outHasAlpha) {
                  outData.writeUInt16BE(rgba.alpha, outIndex + 6);
                }
              }
              break;
            case constants.COLORTYPE_ALPHA:
            case constants.COLORTYPE_GRAYSCALE: {
              let grayscale = (rgba.red + rgba.green + rgba.blue) / 3;
              if (options.bitDepth === 8) {
                outData[outIndex] = grayscale;
                if (outHasAlpha) {
                  outData[outIndex + 1] = rgba.alpha;
                }
              } else {
                outData.writeUInt16BE(grayscale, outIndex);
                if (outHasAlpha) {
                  outData.writeUInt16BE(rgba.alpha, outIndex + 2);
                }
              }
              break;
            }
            default:
              throw new Error("unrecognised color Type " + options.colorType);
          }
          inIndex += inBpp;
          outIndex += outBpp;
        }
      }
      return outData;
    };
  }
});

// node_modules/pngjs/lib/filter-pack.js
var require_filter_pack = __commonJS({
  "node_modules/pngjs/lib/filter-pack.js"(exports, module) {
    "use strict";
    var paethPredictor = require_paeth_predictor();
    function filterNone(pxData, pxPos, byteWidth, rawData, rawPos) {
      for (let x = 0; x < byteWidth; x++) {
        rawData[rawPos + x] = pxData[pxPos + x];
      }
    }
    function filterSumNone(pxData, pxPos, byteWidth) {
      let sum = 0;
      let length = pxPos + byteWidth;
      for (let i = pxPos; i < length; i++) {
        sum += Math.abs(pxData[i]);
      }
      return sum;
    }
    function filterSub(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let val = pxData[pxPos + x] - left;
        rawData[rawPos + x] = val;
      }
    }
    function filterSumSub(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let val = pxData[pxPos + x] - left;
        sum += Math.abs(val);
      }
      return sum;
    }
    function filterUp(pxData, pxPos, byteWidth, rawData, rawPos) {
      for (let x = 0; x < byteWidth; x++) {
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let val = pxData[pxPos + x] - up;
        rawData[rawPos + x] = val;
      }
    }
    function filterSumUp(pxData, pxPos, byteWidth) {
      let sum = 0;
      let length = pxPos + byteWidth;
      for (let x = pxPos; x < length; x++) {
        let up = pxPos > 0 ? pxData[x - byteWidth] : 0;
        let val = pxData[x] - up;
        sum += Math.abs(val);
      }
      return sum;
    }
    function filterAvg(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let val = pxData[pxPos + x] - (left + up >> 1);
        rawData[rawPos + x] = val;
      }
    }
    function filterSumAvg(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let val = pxData[pxPos + x] - (left + up >> 1);
        sum += Math.abs(val);
      }
      return sum;
    }
    function filterPaeth(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let upleft = pxPos > 0 && x >= bpp ? pxData[pxPos + x - (byteWidth + bpp)] : 0;
        let val = pxData[pxPos + x] - paethPredictor(left, up, upleft);
        rawData[rawPos + x] = val;
      }
    }
    function filterSumPaeth(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let upleft = pxPos > 0 && x >= bpp ? pxData[pxPos + x - (byteWidth + bpp)] : 0;
        let val = pxData[pxPos + x] - paethPredictor(left, up, upleft);
        sum += Math.abs(val);
      }
      return sum;
    }
    var filters = {
      0: filterNone,
      1: filterSub,
      2: filterUp,
      3: filterAvg,
      4: filterPaeth
    };
    var filterSums = {
      0: filterSumNone,
      1: filterSumSub,
      2: filterSumUp,
      3: filterSumAvg,
      4: filterSumPaeth
    };
    module.exports = function(pxData, width, height, options, bpp) {
      let filterTypes;
      if (!("filterType" in options) || options.filterType === -1) {
        filterTypes = [0, 1, 2, 3, 4];
      } else if (typeof options.filterType === "number") {
        filterTypes = [options.filterType];
      } else {
        throw new Error("unrecognised filter types");
      }
      if (options.bitDepth === 16) {
        bpp *= 2;
      }
      let byteWidth = width * bpp;
      let rawPos = 0;
      let pxPos = 0;
      let rawData = Buffer.alloc((byteWidth + 1) * height);
      let sel = filterTypes[0];
      for (let y = 0; y < height; y++) {
        if (filterTypes.length > 1) {
          let min = Infinity;
          for (let i = 0; i < filterTypes.length; i++) {
            let sum = filterSums[filterTypes[i]](pxData, pxPos, byteWidth, bpp);
            if (sum < min) {
              sel = filterTypes[i];
              min = sum;
            }
          }
        }
        rawData[rawPos] = sel;
        rawPos++;
        filters[sel](pxData, pxPos, byteWidth, rawData, rawPos, bpp);
        rawPos += byteWidth;
        pxPos += byteWidth;
      }
      return rawData;
    };
  }
});

// node_modules/pngjs/lib/packer.js
var require_packer = __commonJS({
  "node_modules/pngjs/lib/packer.js"(exports, module) {
    "use strict";
    var constants = require_constants();
    var CrcStream = require_crc();
    var bitPacker = require_bitpacker();
    var filter = require_filter_pack();
    var zlib = __require("zlib");
    var Packer = module.exports = function(options) {
      this._options = options;
      options.deflateChunkSize = options.deflateChunkSize || 32 * 1024;
      options.deflateLevel = options.deflateLevel != null ? options.deflateLevel : 9;
      options.deflateStrategy = options.deflateStrategy != null ? options.deflateStrategy : 3;
      options.inputHasAlpha = options.inputHasAlpha != null ? options.inputHasAlpha : true;
      options.deflateFactory = options.deflateFactory || zlib.createDeflate;
      options.bitDepth = options.bitDepth || 8;
      options.colorType = typeof options.colorType === "number" ? options.colorType : constants.COLORTYPE_COLOR_ALPHA;
      options.inputColorType = typeof options.inputColorType === "number" ? options.inputColorType : constants.COLORTYPE_COLOR_ALPHA;
      if ([
        constants.COLORTYPE_GRAYSCALE,
        constants.COLORTYPE_COLOR,
        constants.COLORTYPE_COLOR_ALPHA,
        constants.COLORTYPE_ALPHA
      ].indexOf(options.colorType) === -1) {
        throw new Error(
          "option color type:" + options.colorType + " is not supported at present"
        );
      }
      if ([
        constants.COLORTYPE_GRAYSCALE,
        constants.COLORTYPE_COLOR,
        constants.COLORTYPE_COLOR_ALPHA,
        constants.COLORTYPE_ALPHA
      ].indexOf(options.inputColorType) === -1) {
        throw new Error(
          "option input color type:" + options.inputColorType + " is not supported at present"
        );
      }
      if (options.bitDepth !== 8 && options.bitDepth !== 16) {
        throw new Error(
          "option bit depth:" + options.bitDepth + " is not supported at present"
        );
      }
    };
    Packer.prototype.getDeflateOptions = function() {
      return {
        chunkSize: this._options.deflateChunkSize,
        level: this._options.deflateLevel,
        strategy: this._options.deflateStrategy
      };
    };
    Packer.prototype.createDeflate = function() {
      return this._options.deflateFactory(this.getDeflateOptions());
    };
    Packer.prototype.filterData = function(data, width, height) {
      let packedData = bitPacker(data, width, height, this._options);
      let bpp = constants.COLORTYPE_TO_BPP_MAP[this._options.colorType];
      let filteredData = filter(packedData, width, height, this._options, bpp);
      return filteredData;
    };
    Packer.prototype._packChunk = function(type, data) {
      let len = data ? data.length : 0;
      let buf = Buffer.alloc(len + 12);
      buf.writeUInt32BE(len, 0);
      buf.writeUInt32BE(type, 4);
      if (data) {
        data.copy(buf, 8);
      }
      buf.writeInt32BE(
        CrcStream.crc32(buf.slice(4, buf.length - 4)),
        buf.length - 4
      );
      return buf;
    };
    Packer.prototype.packGAMA = function(gamma) {
      let buf = Buffer.alloc(4);
      buf.writeUInt32BE(Math.floor(gamma * constants.GAMMA_DIVISION), 0);
      return this._packChunk(constants.TYPE_gAMA, buf);
    };
    Packer.prototype.packIHDR = function(width, height) {
      let buf = Buffer.alloc(13);
      buf.writeUInt32BE(width, 0);
      buf.writeUInt32BE(height, 4);
      buf[8] = this._options.bitDepth;
      buf[9] = this._options.colorType;
      buf[10] = 0;
      buf[11] = 0;
      buf[12] = 0;
      return this._packChunk(constants.TYPE_IHDR, buf);
    };
    Packer.prototype.packIDAT = function(data) {
      return this._packChunk(constants.TYPE_IDAT, data);
    };
    Packer.prototype.packIEND = function() {
      return this._packChunk(constants.TYPE_IEND, null);
    };
  }
});

// node_modules/pngjs/lib/packer-async.js
var require_packer_async = __commonJS({
  "node_modules/pngjs/lib/packer-async.js"(exports, module) {
    "use strict";
    var util2 = __require("util");
    var Stream = __require("stream");
    var constants = require_constants();
    var Packer = require_packer();
    var PackerAsync = module.exports = function(opt) {
      Stream.call(this);
      let options = opt || {};
      this._packer = new Packer(options);
      this._deflate = this._packer.createDeflate();
      this.readable = true;
    };
    util2.inherits(PackerAsync, Stream);
    PackerAsync.prototype.pack = function(data, width, height, gamma) {
      this.emit("data", Buffer.from(constants.PNG_SIGNATURE));
      this.emit("data", this._packer.packIHDR(width, height));
      if (gamma) {
        this.emit("data", this._packer.packGAMA(gamma));
      }
      let filteredData = this._packer.filterData(data, width, height);
      this._deflate.on("error", this.emit.bind(this, "error"));
      this._deflate.on(
        "data",
        function(compressedData) {
          this.emit("data", this._packer.packIDAT(compressedData));
        }.bind(this)
      );
      this._deflate.on(
        "end",
        function() {
          this.emit("data", this._packer.packIEND());
          this.emit("end");
        }.bind(this)
      );
      this._deflate.end(filteredData);
    };
  }
});

// node_modules/pngjs/lib/sync-inflate.js
var require_sync_inflate = __commonJS({
  "node_modules/pngjs/lib/sync-inflate.js"(exports, module) {
    "use strict";
    var assert = __require("assert").ok;
    var zlib = __require("zlib");
    var util2 = __require("util");
    var kMaxLength = __require("buffer").kMaxLength;
    function Inflate(opts) {
      if (!(this instanceof Inflate)) {
        return new Inflate(opts);
      }
      if (opts && opts.chunkSize < zlib.Z_MIN_CHUNK) {
        opts.chunkSize = zlib.Z_MIN_CHUNK;
      }
      zlib.Inflate.call(this, opts);
      this._offset = this._offset === void 0 ? this._outOffset : this._offset;
      this._buffer = this._buffer || this._outBuffer;
      if (opts && opts.maxLength != null) {
        this._maxLength = opts.maxLength;
      }
    }
    function createInflate(opts) {
      return new Inflate(opts);
    }
    function _close(engine, callback) {
      if (callback) {
        process.nextTick(callback);
      }
      if (!engine._handle) {
        return;
      }
      engine._handle.close();
      engine._handle = null;
    }
    Inflate.prototype._processChunk = function(chunk, flushFlag, asyncCb) {
      if (typeof asyncCb === "function") {
        return zlib.Inflate._processChunk.call(this, chunk, flushFlag, asyncCb);
      }
      let self = this;
      let availInBefore = chunk && chunk.length;
      let availOutBefore = this._chunkSize - this._offset;
      let leftToInflate = this._maxLength;
      let inOff = 0;
      let buffers = [];
      let nread = 0;
      let error;
      this.on("error", function(err) {
        error = err;
      });
      function handleChunk(availInAfter, availOutAfter) {
        if (self._hadError) {
          return;
        }
        let have = availOutBefore - availOutAfter;
        assert(have >= 0, "have should not go down");
        if (have > 0) {
          let out = self._buffer.slice(self._offset, self._offset + have);
          self._offset += have;
          if (out.length > leftToInflate) {
            out = out.slice(0, leftToInflate);
          }
          buffers.push(out);
          nread += out.length;
          leftToInflate -= out.length;
          if (leftToInflate === 0) {
            return false;
          }
        }
        if (availOutAfter === 0 || self._offset >= self._chunkSize) {
          availOutBefore = self._chunkSize;
          self._offset = 0;
          self._buffer = Buffer.allocUnsafe(self._chunkSize);
        }
        if (availOutAfter === 0) {
          inOff += availInBefore - availInAfter;
          availInBefore = availInAfter;
          return true;
        }
        return false;
      }
      assert(this._handle, "zlib binding closed");
      let res;
      do {
        res = this._handle.writeSync(
          flushFlag,
          chunk,
          // in
          inOff,
          // in_off
          availInBefore,
          // in_len
          this._buffer,
          // out
          this._offset,
          //out_off
          availOutBefore
        );
        res = res || this._writeState;
      } while (!this._hadError && handleChunk(res[0], res[1]));
      if (this._hadError) {
        throw error;
      }
      if (nread >= kMaxLength) {
        _close(this);
        throw new RangeError(
          "Cannot create final Buffer. It would be larger than 0x" + kMaxLength.toString(16) + " bytes"
        );
      }
      let buf = Buffer.concat(buffers, nread);
      _close(this);
      return buf;
    };
    util2.inherits(Inflate, zlib.Inflate);
    function zlibBufferSync(engine, buffer) {
      if (typeof buffer === "string") {
        buffer = Buffer.from(buffer);
      }
      if (!(buffer instanceof Buffer)) {
        throw new TypeError("Not a string or buffer");
      }
      let flushFlag = engine._finishFlushFlag;
      if (flushFlag == null) {
        flushFlag = zlib.Z_FINISH;
      }
      return engine._processChunk(buffer, flushFlag);
    }
    function inflateSync(buffer, opts) {
      return zlibBufferSync(new Inflate(opts), buffer);
    }
    module.exports = exports = inflateSync;
    exports.Inflate = Inflate;
    exports.createInflate = createInflate;
    exports.inflateSync = inflateSync;
  }
});

// node_modules/pngjs/lib/sync-reader.js
var require_sync_reader = __commonJS({
  "node_modules/pngjs/lib/sync-reader.js"(exports, module) {
    "use strict";
    var SyncReader = module.exports = function(buffer) {
      this._buffer = buffer;
      this._reads = [];
    };
    SyncReader.prototype.read = function(length, callback) {
      this._reads.push({
        length: Math.abs(length),
        // if length < 0 then at most this length
        allowLess: length < 0,
        func: callback
      });
    };
    SyncReader.prototype.process = function() {
      while (this._reads.length > 0 && this._buffer.length) {
        let read = this._reads[0];
        if (this._buffer.length && (this._buffer.length >= read.length || read.allowLess)) {
          this._reads.shift();
          let buf = this._buffer;
          this._buffer = buf.slice(read.length);
          read.func.call(this, buf.slice(0, read.length));
        } else {
          break;
        }
      }
      if (this._reads.length > 0) {
        return new Error("There are some read requests waitng on finished stream");
      }
      if (this._buffer.length > 0) {
        return new Error("unrecognised content at end of stream");
      }
    };
  }
});

// node_modules/pngjs/lib/filter-parse-sync.js
var require_filter_parse_sync = __commonJS({
  "node_modules/pngjs/lib/filter-parse-sync.js"(exports) {
    "use strict";
    var SyncReader = require_sync_reader();
    var Filter = require_filter_parse();
    exports.process = function(inBuffer, bitmapInfo) {
      let outBuffers = [];
      let reader = new SyncReader(inBuffer);
      let filter = new Filter(bitmapInfo, {
        read: reader.read.bind(reader),
        write: function(bufferPart) {
          outBuffers.push(bufferPart);
        },
        complete: function() {
        }
      });
      filter.start();
      reader.process();
      return Buffer.concat(outBuffers);
    };
  }
});

// node_modules/pngjs/lib/parser-sync.js
var require_parser_sync = __commonJS({
  "node_modules/pngjs/lib/parser-sync.js"(exports, module) {
    "use strict";
    var hasSyncZlib = true;
    var zlib = __require("zlib");
    var inflateSync = require_sync_inflate();
    if (!zlib.deflateSync) {
      hasSyncZlib = false;
    }
    var SyncReader = require_sync_reader();
    var FilterSync = require_filter_parse_sync();
    var Parser = require_parser();
    var bitmapper = require_bitmapper();
    var formatNormaliser = require_format_normaliser();
    module.exports = function(buffer, options) {
      if (!hasSyncZlib) {
        throw new Error(
          "To use the sync capability of this library in old node versions, please pin pngjs to v2.3.0"
        );
      }
      let err;
      function handleError(_err_) {
        err = _err_;
      }
      let metaData;
      function handleMetaData(_metaData_) {
        metaData = _metaData_;
      }
      function handleTransColor(transColor) {
        metaData.transColor = transColor;
      }
      function handlePalette(palette) {
        metaData.palette = palette;
      }
      function handleSimpleTransparency() {
        metaData.alpha = true;
      }
      let gamma;
      function handleGamma(_gamma_) {
        gamma = _gamma_;
      }
      let inflateDataList = [];
      function handleInflateData(inflatedData2) {
        inflateDataList.push(inflatedData2);
      }
      let reader = new SyncReader(buffer);
      let parser = new Parser(options, {
        read: reader.read.bind(reader),
        error: handleError,
        metadata: handleMetaData,
        gamma: handleGamma,
        palette: handlePalette,
        transColor: handleTransColor,
        inflateData: handleInflateData,
        simpleTransparency: handleSimpleTransparency
      });
      parser.start();
      reader.process();
      if (err) {
        throw err;
      }
      let inflateData = Buffer.concat(inflateDataList);
      inflateDataList.length = 0;
      let inflatedData;
      if (metaData.interlace) {
        inflatedData = zlib.inflateSync(inflateData);
      } else {
        let rowSize = (metaData.width * metaData.bpp * metaData.depth + 7 >> 3) + 1;
        let imageSize = rowSize * metaData.height;
        inflatedData = inflateSync(inflateData, {
          chunkSize: imageSize,
          maxLength: imageSize
        });
      }
      inflateData = null;
      if (!inflatedData || !inflatedData.length) {
        throw new Error("bad png - invalid inflate data response");
      }
      let unfilteredData = FilterSync.process(inflatedData, metaData);
      inflateData = null;
      let bitmapData = bitmapper.dataToBitMap(unfilteredData, metaData);
      unfilteredData = null;
      let normalisedBitmapData = formatNormaliser(bitmapData, metaData);
      metaData.data = normalisedBitmapData;
      metaData.gamma = gamma || 0;
      return metaData;
    };
  }
});

// node_modules/pngjs/lib/packer-sync.js
var require_packer_sync = __commonJS({
  "node_modules/pngjs/lib/packer-sync.js"(exports, module) {
    "use strict";
    var hasSyncZlib = true;
    var zlib = __require("zlib");
    if (!zlib.deflateSync) {
      hasSyncZlib = false;
    }
    var constants = require_constants();
    var Packer = require_packer();
    module.exports = function(metaData, opt) {
      if (!hasSyncZlib) {
        throw new Error(
          "To use the sync capability of this library in old node versions, please pin pngjs to v2.3.0"
        );
      }
      let options = opt || {};
      let packer = new Packer(options);
      let chunks = [];
      chunks.push(Buffer.from(constants.PNG_SIGNATURE));
      chunks.push(packer.packIHDR(metaData.width, metaData.height));
      if (metaData.gamma) {
        chunks.push(packer.packGAMA(metaData.gamma));
      }
      let filteredData = packer.filterData(
        metaData.data,
        metaData.width,
        metaData.height
      );
      let compressedData = zlib.deflateSync(
        filteredData,
        packer.getDeflateOptions()
      );
      filteredData = null;
      if (!compressedData || !compressedData.length) {
        throw new Error("bad png - invalid compressed data response");
      }
      chunks.push(packer.packIDAT(compressedData));
      chunks.push(packer.packIEND());
      return Buffer.concat(chunks);
    };
  }
});

// node_modules/pngjs/lib/png-sync.js
var require_png_sync = __commonJS({
  "node_modules/pngjs/lib/png-sync.js"(exports) {
    "use strict";
    var parse = require_parser_sync();
    var pack = require_packer_sync();
    exports.read = function(buffer, options) {
      return parse(buffer, options || {});
    };
    exports.write = function(png, options) {
      return pack(png, options);
    };
  }
});

// node_modules/pngjs/lib/png.js
var require_png = __commonJS({
  "node_modules/pngjs/lib/png.js"(exports) {
    "use strict";
    var util2 = __require("util");
    var Stream = __require("stream");
    var Parser = require_parser_async();
    var Packer = require_packer_async();
    var PNGSync = require_png_sync();
    var PNG = exports.PNG = function(options) {
      Stream.call(this);
      options = options || {};
      this.width = options.width | 0;
      this.height = options.height | 0;
      this.data = this.width > 0 && this.height > 0 ? Buffer.alloc(4 * this.width * this.height) : null;
      if (options.fill && this.data) {
        this.data.fill(0);
      }
      this.gamma = 0;
      this.readable = this.writable = true;
      this._parser = new Parser(options);
      this._parser.on("error", this.emit.bind(this, "error"));
      this._parser.on("close", this._handleClose.bind(this));
      this._parser.on("metadata", this._metadata.bind(this));
      this._parser.on("gamma", this._gamma.bind(this));
      this._parser.on(
        "parsed",
        function(data) {
          this.data = data;
          this.emit("parsed", data);
        }.bind(this)
      );
      this._packer = new Packer(options);
      this._packer.on("data", this.emit.bind(this, "data"));
      this._packer.on("end", this.emit.bind(this, "end"));
      this._parser.on("close", this._handleClose.bind(this));
      this._packer.on("error", this.emit.bind(this, "error"));
    };
    util2.inherits(PNG, Stream);
    PNG.sync = PNGSync;
    PNG.prototype.pack = function() {
      if (!this.data || !this.data.length) {
        this.emit("error", "No data provided");
        return this;
      }
      process.nextTick(
        function() {
          this._packer.pack(this.data, this.width, this.height, this.gamma);
        }.bind(this)
      );
      return this;
    };
    PNG.prototype.parse = function(data, callback) {
      if (callback) {
        let onParsed, onError;
        onParsed = function(parsedData) {
          this.removeListener("error", onError);
          this.data = parsedData;
          callback(null, this);
        }.bind(this);
        onError = function(err) {
          this.removeListener("parsed", onParsed);
          callback(err, null);
        }.bind(this);
        this.once("parsed", onParsed);
        this.once("error", onError);
      }
      this.end(data);
      return this;
    };
    PNG.prototype.write = function(data) {
      this._parser.write(data);
      return true;
    };
    PNG.prototype.end = function(data) {
      this._parser.end(data);
    };
    PNG.prototype._metadata = function(metadata) {
      this.width = metadata.width;
      this.height = metadata.height;
      this.emit("metadata", metadata);
    };
    PNG.prototype._gamma = function(gamma) {
      this.gamma = gamma;
    };
    PNG.prototype._handleClose = function() {
      if (!this._parser.writable && !this._packer.readable) {
        this.emit("close");
      }
    };
    PNG.bitblt = function(src, dst, srcX, srcY, width, height, deltaX, deltaY) {
      srcX |= 0;
      srcY |= 0;
      width |= 0;
      height |= 0;
      deltaX |= 0;
      deltaY |= 0;
      if (srcX > src.width || srcY > src.height || srcX + width > src.width || srcY + height > src.height) {
        throw new Error("bitblt reading outside image");
      }
      if (deltaX > dst.width || deltaY > dst.height || deltaX + width > dst.width || deltaY + height > dst.height) {
        throw new Error("bitblt writing outside image");
      }
      for (let y = 0; y < height; y++) {
        src.data.copy(
          dst.data,
          (deltaY + y) * dst.width + deltaX << 2,
          (srcY + y) * src.width + srcX << 2,
          (srcY + y) * src.width + srcX + width << 2
        );
      }
    };
    PNG.prototype.bitblt = function(dst, srcX, srcY, width, height, deltaX, deltaY) {
      PNG.bitblt(this, dst, srcX, srcY, width, height, deltaX, deltaY);
      return this;
    };
    PNG.adjustGamma = function(src) {
      if (src.gamma) {
        for (let y = 0; y < src.height; y++) {
          for (let x = 0; x < src.width; x++) {
            let idx = src.width * y + x << 2;
            for (let i = 0; i < 3; i++) {
              let sample = src.data[idx + i] / 255;
              sample = Math.pow(sample, 1 / 2.2 / src.gamma);
              src.data[idx + i] = Math.round(sample * 255);
            }
          }
        }
        src.gamma = 0;
      }
    };
    PNG.prototype.adjustGamma = function() {
      PNG.adjustGamma(this);
    };
  }
});

// node_modules/qrcode/lib/renderer/utils.js
var require_utils2 = __commonJS({
  "node_modules/qrcode/lib/renderer/utils.js"(exports) {
    function hex2rgba(hex) {
      if (typeof hex === "number") {
        hex = hex.toString();
      }
      if (typeof hex !== "string") {
        throw new Error("Color should be defined as hex string");
      }
      let hexCode = hex.slice().replace("#", "").split("");
      if (hexCode.length < 3 || hexCode.length === 5 || hexCode.length > 8) {
        throw new Error("Invalid hex color: " + hex);
      }
      if (hexCode.length === 3 || hexCode.length === 4) {
        hexCode = Array.prototype.concat.apply([], hexCode.map(function(c) {
          return [c, c];
        }));
      }
      if (hexCode.length === 6) hexCode.push("F", "F");
      const hexValue = parseInt(hexCode.join(""), 16);
      return {
        r: hexValue >> 24 & 255,
        g: hexValue >> 16 & 255,
        b: hexValue >> 8 & 255,
        a: hexValue & 255,
        hex: "#" + hexCode.slice(0, 6).join("")
      };
    }
    exports.getOptions = function getOptions(options) {
      if (!options) options = {};
      if (!options.color) options.color = {};
      const margin = typeof options.margin === "undefined" || options.margin === null || options.margin < 0 ? 4 : options.margin;
      const width = options.width && options.width >= 21 ? options.width : void 0;
      const scale = options.scale || 4;
      return {
        width,
        scale: width ? 4 : scale,
        margin,
        color: {
          dark: hex2rgba(options.color.dark || "#000000ff"),
          light: hex2rgba(options.color.light || "#ffffffff")
        },
        type: options.type,
        rendererOpts: options.rendererOpts || {}
      };
    };
    exports.getScale = function getScale(qrSize, opts) {
      return opts.width && opts.width >= qrSize + opts.margin * 2 ? opts.width / (qrSize + opts.margin * 2) : opts.scale;
    };
    exports.getImageWidth = function getImageWidth(qrSize, opts) {
      const scale = exports.getScale(qrSize, opts);
      return Math.floor((qrSize + opts.margin * 2) * scale);
    };
    exports.qrToImageData = function qrToImageData(imgData, qr, opts) {
      const size = qr.modules.size;
      const data = qr.modules.data;
      const scale = exports.getScale(size, opts);
      const symbolSize = Math.floor((size + opts.margin * 2) * scale);
      const scaledMargin = opts.margin * scale;
      const palette = [opts.color.light, opts.color.dark];
      for (let i = 0; i < symbolSize; i++) {
        for (let j = 0; j < symbolSize; j++) {
          let posDst = (i * symbolSize + j) * 4;
          let pxColor = opts.color.light;
          if (i >= scaledMargin && j >= scaledMargin && i < symbolSize - scaledMargin && j < symbolSize - scaledMargin) {
            const iSrc = Math.floor((i - scaledMargin) / scale);
            const jSrc = Math.floor((j - scaledMargin) / scale);
            pxColor = palette[data[iSrc * size + jSrc] ? 1 : 0];
          }
          imgData[posDst++] = pxColor.r;
          imgData[posDst++] = pxColor.g;
          imgData[posDst++] = pxColor.b;
          imgData[posDst] = pxColor.a;
        }
      }
    };
  }
});

// node_modules/qrcode/lib/renderer/png.js
var require_png2 = __commonJS({
  "node_modules/qrcode/lib/renderer/png.js"(exports) {
    var fs5 = __require("fs");
    var PNG = require_png().PNG;
    var Utils = require_utils2();
    exports.render = function render(qrData, options) {
      const opts = Utils.getOptions(options);
      const pngOpts = opts.rendererOpts;
      const size = Utils.getImageWidth(qrData.modules.size, opts);
      pngOpts.width = size;
      pngOpts.height = size;
      const pngImage = new PNG(pngOpts);
      Utils.qrToImageData(pngImage.data, qrData, opts);
      return pngImage;
    };
    exports.renderToDataURL = function renderToDataURL(qrData, options, cb) {
      if (typeof cb === "undefined") {
        cb = options;
        options = void 0;
      }
      exports.renderToBuffer(qrData, options, function(err, output) {
        if (err) cb(err);
        let url = "data:image/png;base64,";
        url += output.toString("base64");
        cb(null, url);
      });
    };
    exports.renderToBuffer = function renderToBuffer(qrData, options, cb) {
      if (typeof cb === "undefined") {
        cb = options;
        options = void 0;
      }
      const png = exports.render(qrData, options);
      const buffer = [];
      png.on("error", cb);
      png.on("data", function(data) {
        buffer.push(data);
      });
      png.on("end", function() {
        cb(null, Buffer.concat(buffer));
      });
      png.pack();
    };
    exports.renderToFile = function renderToFile(path5, qrData, options, cb) {
      if (typeof cb === "undefined") {
        cb = options;
        options = void 0;
      }
      let called = false;
      const done = (...args) => {
        if (called) return;
        called = true;
        cb.apply(null, args);
      };
      const stream = fs5.createWriteStream(path5);
      stream.on("error", done);
      stream.on("close", done);
      exports.renderToFileStream(stream, qrData, options);
    };
    exports.renderToFileStream = function renderToFileStream(stream, qrData, options) {
      const png = exports.render(qrData, options);
      png.pack().pipe(stream);
    };
  }
});

// node_modules/qrcode/lib/renderer/utf8.js
var require_utf8 = __commonJS({
  "node_modules/qrcode/lib/renderer/utf8.js"(exports) {
    var Utils = require_utils2();
    var BLOCK_CHAR = {
      WW: " ",
      WB: "\u2584",
      BB: "\u2588",
      BW: "\u2580"
    };
    var INVERTED_BLOCK_CHAR = {
      BB: " ",
      BW: "\u2584",
      WW: "\u2588",
      WB: "\u2580"
    };
    function getBlockChar(top, bottom, blocks) {
      if (top && bottom) return blocks.BB;
      if (top && !bottom) return blocks.BW;
      if (!top && bottom) return blocks.WB;
      return blocks.WW;
    }
    exports.render = function(qrData, options, cb) {
      const opts = Utils.getOptions(options);
      let blocks = BLOCK_CHAR;
      if (opts.color.dark.hex === "#ffffff" || opts.color.light.hex === "#000000") {
        blocks = INVERTED_BLOCK_CHAR;
      }
      const size = qrData.modules.size;
      const data = qrData.modules.data;
      let output = "";
      let hMargin = Array(size + opts.margin * 2 + 1).join(blocks.WW);
      hMargin = Array(opts.margin / 2 + 1).join(hMargin + "\n");
      const vMargin = Array(opts.margin + 1).join(blocks.WW);
      output += hMargin;
      for (let i = 0; i < size; i += 2) {
        output += vMargin;
        for (let j = 0; j < size; j++) {
          const topModule = data[i * size + j];
          const bottomModule = data[(i + 1) * size + j];
          output += getBlockChar(topModule, bottomModule, blocks);
        }
        output += vMargin + "\n";
      }
      output += hMargin.slice(0, -1);
      if (typeof cb === "function") {
        cb(null, output);
      }
      return output;
    };
    exports.renderToFile = function renderToFile(path5, qrData, options, cb) {
      if (typeof cb === "undefined") {
        cb = options;
        options = void 0;
      }
      const fs5 = __require("fs");
      const utf8 = exports.render(qrData, options);
      fs5.writeFile(path5, utf8, cb);
    };
  }
});

// node_modules/qrcode/lib/renderer/terminal/terminal.js
var require_terminal = __commonJS({
  "node_modules/qrcode/lib/renderer/terminal/terminal.js"(exports) {
    exports.render = function(qrData, options, cb) {
      const size = qrData.modules.size;
      const data = qrData.modules.data;
      const black = "\x1B[40m  \x1B[0m";
      const white = "\x1B[47m  \x1B[0m";
      let output = "";
      const hMargin = Array(size + 3).join(white);
      const vMargin = Array(2).join(white);
      output += hMargin + "\n";
      for (let i = 0; i < size; ++i) {
        output += white;
        for (let j = 0; j < size; j++) {
          output += data[i * size + j] ? black : white;
        }
        output += vMargin + "\n";
      }
      output += hMargin + "\n";
      if (typeof cb === "function") {
        cb(null, output);
      }
      return output;
    };
  }
});

// node_modules/qrcode/lib/renderer/terminal/terminal-small.js
var require_terminal_small = __commonJS({
  "node_modules/qrcode/lib/renderer/terminal/terminal-small.js"(exports) {
    var backgroundWhite = "\x1B[47m";
    var backgroundBlack = "\x1B[40m";
    var foregroundWhite = "\x1B[37m";
    var foregroundBlack = "\x1B[30m";
    var reset = "\x1B[0m";
    var lineSetupNormal = backgroundWhite + foregroundBlack;
    var lineSetupInverse = backgroundBlack + foregroundWhite;
    var createPalette = function(lineSetup, foregroundWhite2, foregroundBlack2) {
      return {
        // 1 ... white, 2 ... black, 0 ... transparent (default)
        "00": reset + " " + lineSetup,
        "01": reset + foregroundWhite2 + "\u2584" + lineSetup,
        "02": reset + foregroundBlack2 + "\u2584" + lineSetup,
        10: reset + foregroundWhite2 + "\u2580" + lineSetup,
        11: " ",
        12: "\u2584",
        20: reset + foregroundBlack2 + "\u2580" + lineSetup,
        21: "\u2580",
        22: "\u2588"
      };
    };
    var mkCodePixel = function(modules, size, x, y) {
      const sizePlus = size + 1;
      if (x >= sizePlus || y >= sizePlus || y < -1 || x < -1) return "0";
      if (x >= size || y >= size || y < 0 || x < 0) return "1";
      const idx = y * size + x;
      return modules[idx] ? "2" : "1";
    };
    var mkCode = function(modules, size, x, y) {
      return mkCodePixel(modules, size, x, y) + mkCodePixel(modules, size, x, y + 1);
    };
    exports.render = function(qrData, options, cb) {
      const size = qrData.modules.size;
      const data = qrData.modules.data;
      const inverse = !!(options && options.inverse);
      const lineSetup = options && options.inverse ? lineSetupInverse : lineSetupNormal;
      const white = inverse ? foregroundBlack : foregroundWhite;
      const black = inverse ? foregroundWhite : foregroundBlack;
      const palette = createPalette(lineSetup, white, black);
      const newLine = reset + "\n" + lineSetup;
      let output = lineSetup;
      for (let y = -1; y < size + 1; y += 2) {
        for (let x = -1; x < size; x++) {
          output += palette[mkCode(data, size, x, y)];
        }
        output += palette[mkCode(data, size, size, y)] + newLine;
      }
      output += reset;
      if (typeof cb === "function") {
        cb(null, output);
      }
      return output;
    };
  }
});

// node_modules/qrcode/lib/renderer/terminal.js
var require_terminal2 = __commonJS({
  "node_modules/qrcode/lib/renderer/terminal.js"(exports) {
    var big = require_terminal();
    var small = require_terminal_small();
    exports.render = function(qrData, options, cb) {
      if (options && options.small) {
        return small.render(qrData, options, cb);
      }
      return big.render(qrData, options, cb);
    };
  }
});

// node_modules/qrcode/lib/renderer/svg-tag.js
var require_svg_tag = __commonJS({
  "node_modules/qrcode/lib/renderer/svg-tag.js"(exports) {
    var Utils = require_utils2();
    function getColorAttrib(color, attrib) {
      const alpha = color.a / 255;
      const str = attrib + '="' + color.hex + '"';
      return alpha < 1 ? str + " " + attrib + '-opacity="' + alpha.toFixed(2).slice(1) + '"' : str;
    }
    function svgCmd(cmd, x, y) {
      let str = cmd + x;
      if (typeof y !== "undefined") str += " " + y;
      return str;
    }
    function qrToPath(data, size, margin) {
      let path5 = "";
      let moveBy = 0;
      let newRow = false;
      let lineLength = 0;
      for (let i = 0; i < data.length; i++) {
        const col = Math.floor(i % size);
        const row = Math.floor(i / size);
        if (!col && !newRow) newRow = true;
        if (data[i]) {
          lineLength++;
          if (!(i > 0 && col > 0 && data[i - 1])) {
            path5 += newRow ? svgCmd("M", col + margin, 0.5 + row + margin) : svgCmd("m", moveBy, 0);
            moveBy = 0;
            newRow = false;
          }
          if (!(col + 1 < size && data[i + 1])) {
            path5 += svgCmd("h", lineLength);
            lineLength = 0;
          }
        } else {
          moveBy++;
        }
      }
      return path5;
    }
    exports.render = function render(qrData, options, cb) {
      const opts = Utils.getOptions(options);
      const size = qrData.modules.size;
      const data = qrData.modules.data;
      const qrcodesize = size + opts.margin * 2;
      const bg = !opts.color.light.a ? "" : "<path " + getColorAttrib(opts.color.light, "fill") + ' d="M0 0h' + qrcodesize + "v" + qrcodesize + 'H0z"/>';
      const path5 = "<path " + getColorAttrib(opts.color.dark, "stroke") + ' d="' + qrToPath(data, size, opts.margin) + '"/>';
      const viewBox = 'viewBox="0 0 ' + qrcodesize + " " + qrcodesize + '"';
      const width = !opts.width ? "" : 'width="' + opts.width + '" height="' + opts.width + '" ';
      const svgTag = '<svg xmlns="http://www.w3.org/2000/svg" ' + width + viewBox + ' shape-rendering="crispEdges">' + bg + path5 + "</svg>\n";
      if (typeof cb === "function") {
        cb(null, svgTag);
      }
      return svgTag;
    };
  }
});

// node_modules/qrcode/lib/renderer/svg.js
var require_svg = __commonJS({
  "node_modules/qrcode/lib/renderer/svg.js"(exports) {
    var svgTagRenderer = require_svg_tag();
    exports.render = svgTagRenderer.render;
    exports.renderToFile = function renderToFile(path5, qrData, options, cb) {
      if (typeof cb === "undefined") {
        cb = options;
        options = void 0;
      }
      const fs5 = __require("fs");
      const svgTag = exports.render(qrData, options);
      const xmlStr = '<?xml version="1.0" encoding="utf-8"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">' + svgTag;
      fs5.writeFile(path5, xmlStr, cb);
    };
  }
});

// node_modules/qrcode/lib/renderer/canvas.js
var require_canvas = __commonJS({
  "node_modules/qrcode/lib/renderer/canvas.js"(exports) {
    var Utils = require_utils2();
    function clearCanvas(ctx, canvas, size) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!canvas.style) canvas.style = {};
      canvas.height = size;
      canvas.width = size;
      canvas.style.height = size + "px";
      canvas.style.width = size + "px";
    }
    function getCanvasElement() {
      try {
        return document.createElement("canvas");
      } catch (e) {
        throw new Error("You need to specify a canvas element");
      }
    }
    exports.render = function render(qrData, canvas, options) {
      let opts = options;
      let canvasEl = canvas;
      if (typeof opts === "undefined" && (!canvas || !canvas.getContext)) {
        opts = canvas;
        canvas = void 0;
      }
      if (!canvas) {
        canvasEl = getCanvasElement();
      }
      opts = Utils.getOptions(opts);
      const size = Utils.getImageWidth(qrData.modules.size, opts);
      const ctx = canvasEl.getContext("2d");
      const image = ctx.createImageData(size, size);
      Utils.qrToImageData(image.data, qrData, opts);
      clearCanvas(ctx, canvasEl, size);
      ctx.putImageData(image, 0, 0);
      return canvasEl;
    };
    exports.renderToDataURL = function renderToDataURL(qrData, canvas, options) {
      let opts = options;
      if (typeof opts === "undefined" && (!canvas || !canvas.getContext)) {
        opts = canvas;
        canvas = void 0;
      }
      if (!opts) opts = {};
      const canvasEl = exports.render(qrData, canvas, opts);
      const type = opts.type || "image/png";
      const rendererOpts = opts.rendererOpts || {};
      return canvasEl.toDataURL(type, rendererOpts.quality);
    };
  }
});

// node_modules/qrcode/lib/browser.js
var require_browser = __commonJS({
  "node_modules/qrcode/lib/browser.js"(exports) {
    var canPromise = require_can_promise();
    var QRCode2 = require_qrcode();
    var CanvasRenderer = require_canvas();
    var SvgRenderer = require_svg_tag();
    function renderCanvas(renderFunc, canvas, text, opts, cb) {
      const args = [].slice.call(arguments, 1);
      const argsNum = args.length;
      const isLastArgCb = typeof args[argsNum - 1] === "function";
      if (!isLastArgCb && !canPromise()) {
        throw new Error("Callback required as last argument");
      }
      if (isLastArgCb) {
        if (argsNum < 2) {
          throw new Error("Too few arguments provided");
        }
        if (argsNum === 2) {
          cb = text;
          text = canvas;
          canvas = opts = void 0;
        } else if (argsNum === 3) {
          if (canvas.getContext && typeof cb === "undefined") {
            cb = opts;
            opts = void 0;
          } else {
            cb = opts;
            opts = text;
            text = canvas;
            canvas = void 0;
          }
        }
      } else {
        if (argsNum < 1) {
          throw new Error("Too few arguments provided");
        }
        if (argsNum === 1) {
          text = canvas;
          canvas = opts = void 0;
        } else if (argsNum === 2 && !canvas.getContext) {
          opts = text;
          text = canvas;
          canvas = void 0;
        }
        return new Promise(function(resolve, reject) {
          try {
            const data = QRCode2.create(text, opts);
            resolve(renderFunc(data, canvas, opts));
          } catch (e) {
            reject(e);
          }
        });
      }
      try {
        const data = QRCode2.create(text, opts);
        cb(null, renderFunc(data, canvas, opts));
      } catch (e) {
        cb(e);
      }
    }
    exports.create = QRCode2.create;
    exports.toCanvas = renderCanvas.bind(null, CanvasRenderer.render);
    exports.toDataURL = renderCanvas.bind(null, CanvasRenderer.renderToDataURL);
    exports.toString = renderCanvas.bind(null, function(data, _, opts) {
      return SvgRenderer.render(data, opts);
    });
  }
});

// node_modules/qrcode/lib/server.js
var require_server = __commonJS({
  "node_modules/qrcode/lib/server.js"(exports) {
    var canPromise = require_can_promise();
    var QRCode2 = require_qrcode();
    var PngRenderer = require_png2();
    var Utf8Renderer = require_utf8();
    var TerminalRenderer = require_terminal2();
    var SvgRenderer = require_svg();
    function checkParams(text, opts, cb) {
      if (typeof text === "undefined") {
        throw new Error("String required as first argument");
      }
      if (typeof cb === "undefined") {
        cb = opts;
        opts = {};
      }
      if (typeof cb !== "function") {
        if (!canPromise()) {
          throw new Error("Callback required as last argument");
        } else {
          opts = cb || {};
          cb = null;
        }
      }
      return {
        opts,
        cb
      };
    }
    function getTypeFromFilename(path5) {
      return path5.slice((path5.lastIndexOf(".") - 1 >>> 0) + 2).toLowerCase();
    }
    function getRendererFromType(type) {
      switch (type) {
        case "svg":
          return SvgRenderer;
        case "txt":
        case "utf8":
          return Utf8Renderer;
        case "png":
        case "image/png":
        default:
          return PngRenderer;
      }
    }
    function getStringRendererFromType(type) {
      switch (type) {
        case "svg":
          return SvgRenderer;
        case "terminal":
          return TerminalRenderer;
        case "utf8":
        default:
          return Utf8Renderer;
      }
    }
    function render(renderFunc, text, params) {
      if (!params.cb) {
        return new Promise(function(resolve, reject) {
          try {
            const data = QRCode2.create(text, params.opts);
            return renderFunc(data, params.opts, function(err, data2) {
              return err ? reject(err) : resolve(data2);
            });
          } catch (e) {
            reject(e);
          }
        });
      }
      try {
        const data = QRCode2.create(text, params.opts);
        return renderFunc(data, params.opts, params.cb);
      } catch (e) {
        params.cb(e);
      }
    }
    exports.create = QRCode2.create;
    exports.toCanvas = require_browser().toCanvas;
    exports.toString = function toString(text, opts, cb) {
      const params = checkParams(text, opts, cb);
      const type = params.opts ? params.opts.type : void 0;
      const renderer = getStringRendererFromType(type);
      return render(renderer.render, text, params);
    };
    exports.toDataURL = function toDataURL(text, opts, cb) {
      const params = checkParams(text, opts, cb);
      const renderer = getRendererFromType(params.opts.type);
      return render(renderer.renderToDataURL, text, params);
    };
    exports.toBuffer = function toBuffer(text, opts, cb) {
      const params = checkParams(text, opts, cb);
      const renderer = getRendererFromType(params.opts.type);
      return render(renderer.renderToBuffer, text, params);
    };
    exports.toFile = function toFile(path5, text, opts, cb) {
      if (typeof path5 !== "string" || !(typeof text === "string" || typeof text === "object")) {
        throw new Error("Invalid argument");
      }
      if (arguments.length < 3 && !canPromise()) {
        throw new Error("Too few arguments provided");
      }
      const params = checkParams(text, opts, cb);
      const type = params.opts.type || getTypeFromFilename(path5);
      const renderer = getRendererFromType(type);
      const renderToFile = renderer.renderToFile.bind(null, path5);
      return render(renderToFile, text, params);
    };
    exports.toFileStream = function toFileStream(stream, text, opts) {
      if (arguments.length < 2) {
        throw new Error("Too few arguments provided");
      }
      const params = checkParams(text, opts, stream.emit.bind(stream, "error"));
      const renderer = getRendererFromType("png");
      const renderToFileStream = renderer.renderToFileStream.bind(null, stream);
      render(renderToFileStream, text, params);
    };
  }
});

// node_modules/qrcode/lib/index.js
var require_lib = __commonJS({
  "node_modules/qrcode/lib/index.js"(exports, module) {
    module.exports = require_server();
  }
});

// node_modules/zod/v3/external.js
var external_exports = {};
__export(external_exports, {
  BRAND: () => BRAND,
  DIRTY: () => DIRTY,
  EMPTY_PATH: () => EMPTY_PATH,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  OK: () => OK,
  ParseStatus: () => ParseStatus,
  Schema: () => ZodType,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBigInt: () => ZodBigInt,
  ZodBoolean: () => ZodBoolean,
  ZodBranded: () => ZodBranded,
  ZodCatch: () => ZodCatch,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodEffects: () => ZodEffects,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNativeEnum: () => ZodNativeEnum,
  ZodNever: () => ZodNever,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodParsedType: () => ZodParsedType,
  ZodPipeline: () => ZodPipeline,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSchema: () => ZodType,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodSymbol: () => ZodSymbol,
  ZodTransformer: () => ZodEffects,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  addIssueToContext: () => addIssueToContext,
  any: () => anyType,
  array: () => arrayType,
  bigint: () => bigIntType,
  boolean: () => booleanType,
  coerce: () => coerce,
  custom: () => custom,
  date: () => dateType,
  datetimeRegex: () => datetimeRegex,
  defaultErrorMap: () => en_default,
  discriminatedUnion: () => discriminatedUnionType,
  effect: () => effectsType,
  enum: () => enumType,
  function: () => functionType,
  getErrorMap: () => getErrorMap,
  getParsedType: () => getParsedType,
  instanceof: () => instanceOfType,
  intersection: () => intersectionType,
  isAborted: () => isAborted,
  isAsync: () => isAsync,
  isDirty: () => isDirty,
  isValid: () => isValid,
  late: () => late,
  lazy: () => lazyType,
  literal: () => literalType,
  makeIssue: () => makeIssue,
  map: () => mapType,
  nan: () => nanType,
  nativeEnum: () => nativeEnumType,
  never: () => neverType,
  null: () => nullType,
  nullable: () => nullableType,
  number: () => numberType,
  object: () => objectType,
  objectUtil: () => objectUtil,
  oboolean: () => oboolean,
  onumber: () => onumber,
  optional: () => optionalType,
  ostring: () => ostring,
  pipeline: () => pipelineType,
  preprocess: () => preprocessType,
  promise: () => promiseType,
  quotelessJson: () => quotelessJson,
  record: () => recordType,
  set: () => setType,
  setErrorMap: () => setErrorMap,
  strictObject: () => strictObjectType,
  string: () => stringType,
  symbol: () => symbolType,
  transformer: () => effectsType,
  tuple: () => tupleType,
  undefined: () => undefinedType,
  union: () => unionType,
  unknown: () => unknownType,
  util: () => util,
  void: () => voidType
});

// node_modules/zod/v3/helpers/util.js
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj = {};
    for (const item of items) {
      obj[item] = item;
    }
    return obj;
  };
  util2.getValidEnumValues = (obj) => {
    const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj) => {
    return util2.objectKeys(obj).map(function(e) {
      return obj[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
};

// node_modules/zod/v3/ZodError.js
var ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
var quotelessJson = (obj) => {
  const json = JSON.stringify(obj, null, 2);
  return json.replace(/"([^"]+)":/g, "$1:");
};
var ZodError = class _ZodError extends Error {
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = (error) => {
      for (const issue of error.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    };
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof _ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
};
ZodError.create = (issues) => {
  const error = new ZodError(issues);
  return error;
};

// node_modules/zod/v3/locales/en.js
var errorMap = (issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
};
var en_default = errorMap;

// node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}

// node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = (params) => {
  const { data, path: path5, errorMaps, issueData } = params;
  const fullPath = [...path5, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage
  };
};
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === en_default ? void 0 : en_default
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
var ParseStatus = class _ParseStatus {
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return _ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
};
var INVALID = Object.freeze({
  status: "aborted"
});
var DIRTY = (value) => ({ status: "dirty", value });
var OK = (value) => ({ status: "valid", value });
var isAborted = (x) => x.status === "aborted";
var isDirty = (x) => x.status === "dirty";
var isValid = (x) => x.status === "valid";
var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

// node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));

// node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
  constructor(parent, value, path5, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path5;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
};
var handleResult = (ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error = new ZodError(ctx.common.issues);
        this._error = error;
        return this._error;
      }
    };
  }
};
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = (iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  };
  return { errorMap: customMap, description };
}
var ZodType = class {
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: params?.async ?? false,
        contextualErrorMap: params?.errorMap
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err) {
        if (err?.message?.toLowerCase()?.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params?.errorMap,
        async: true
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = (val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    };
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = () => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      });
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: (data) => this["~validate"](data)
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
  if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && decoded?.typ !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
function isValidCidr(ip, version) {
  if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
var ZodString = class _ZodString extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      offset: options?.offset ?? false,
      local: options?.local ?? false,
      ...errorUtil.errToObj(options?.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      ...errorUtil.errToObj(options?.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options?.position,
      ...errorUtil.errToObj(options?.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
var ZodNumber = class _ZodNumber extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max);
  }
};
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodBigInt = class _ZodBigInt extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
var ZodBoolean = class extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodDate = class _ZodDate extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new _ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min != null ? new Date(min) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
};
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: params?.coerce || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
var ZodSymbol = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
var ZodUndefined = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
var ZodNull = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
var ZodAny = class extends ZodType {
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
var ZodUnknown = class extends ZodType {
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
var ZodNever = class extends ZodType {
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
};
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
var ZodVoid = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
var ZodArray = class _ZodArray extends ZodType {
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new _ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new _ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new _ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
var ZodObject = class _ZodObject extends ZodType {
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") {
      } else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: (issue, ctx) => {
          const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }
      } : {}
    });
  }
  strip() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new _ZodObject({
      ...this._def,
      shape: () => ({
        ...this._def.shape(),
        ...augmentation
      })
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new _ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: () => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index) {
    return new _ZodObject({
      ...this._def,
      catchall: index
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
};
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
var ZodUnion = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
};
ZodUnion.create = (types, params) => {
  return new ZodUnion({
    options: types,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
var getDiscriminator = (type) => {
  if (type instanceof ZodLazy) {
    return getDiscriminator(type.schema);
  } else if (type instanceof ZodEffects) {
    return getDiscriminator(type.innerType());
  } else if (type instanceof ZodLiteral) {
    return [type.value];
  } else if (type instanceof ZodEnum) {
    return type.options;
  } else if (type instanceof ZodNativeEnum) {
    return util.objectValues(type.enum);
  } else if (type instanceof ZodDefault) {
    return getDiscriminator(type._def.innerType);
  } else if (type instanceof ZodUndefined) {
    return [void 0];
  } else if (type instanceof ZodNull) {
    return [null];
  } else if (type instanceof ZodOptional) {
    return [void 0, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodNullable) {
    return [null, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodBranded) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodReadonly) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodCatch) {
    return getDiscriminator(type._def.innerType);
  } else {
    return [];
  }
};
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const discriminator = this.discriminator;
    const discriminatorValue = ctx.data[discriminator];
    const option = this.optionsMap.get(discriminatorValue);
    if (!option) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union_discriminator,
        options: Array.from(this.optionsMap.keys()),
        path: [discriminator]
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return option._parseAsync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    } else {
      return option._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    }
  }
  get discriminator() {
    return this._def.discriminator;
  }
  get options() {
    return this._def.options;
  }
  get optionsMap() {
    return this._def.optionsMap;
  }
  /**
   * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
   * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
   * have a different value for each object in the union.
   * @param discriminator the name of the discriminator property
   * @param types an array of object schemas
   * @param params
   */
  static create(discriminator, options, params) {
    const optionsMap = /* @__PURE__ */ new Map();
    for (const type of options) {
      const discriminatorValues = getDiscriminator(type.shape[discriminator]);
      if (!discriminatorValues.length) {
        throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
      }
      for (const value of discriminatorValues) {
        if (optionsMap.has(value)) {
          throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
        }
        optionsMap.set(value, type);
      }
    }
    return new _ZodDiscriminatedUnion({
      typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
      discriminator,
      options,
      optionsMap,
      ...processCreateParams(params)
    });
  }
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
var ZodIntersection = class extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = (parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    };
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
};
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
var ZodTuple = class _ZodTuple extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new _ZodTuple({
      ...this._def,
      rest
    });
  }
};
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
var ZodRecord = class _ZodRecord extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new _ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new _ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
};
var ZodMap = class extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
};
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
var ZodSet = class _ZodSet extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new _ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new _ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
var ZodFunction = class _ZodFunction extends ZodType {
  constructor() {
    super(...arguments);
    this.validate = this.implement;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.function) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.function,
        received: ctx.parsedType
      });
      return INVALID;
    }
    function makeArgsIssue(args, error) {
      return makeIssue({
        data: args,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_arguments,
          argumentsError: error
        }
      });
    }
    function makeReturnsIssue(returns, error) {
      return makeIssue({
        data: returns,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_return_type,
          returnTypeError: error
        }
      });
    }
    const params = { errorMap: ctx.common.contextualErrorMap };
    const fn = ctx.data;
    if (this._def.returns instanceof ZodPromise) {
      const me = this;
      return OK(async function(...args) {
        const error = new ZodError([]);
        const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
          error.addIssue(makeArgsIssue(args, e));
          throw error;
        });
        const result = await Reflect.apply(fn, this, parsedArgs);
        const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
          error.addIssue(makeReturnsIssue(result, e));
          throw error;
        });
        return parsedReturns;
      });
    } else {
      const me = this;
      return OK(function(...args) {
        const parsedArgs = me._def.args.safeParse(args, params);
        if (!parsedArgs.success) {
          throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
        }
        const result = Reflect.apply(fn, this, parsedArgs.data);
        const parsedReturns = me._def.returns.safeParse(result, params);
        if (!parsedReturns.success) {
          throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
        }
        return parsedReturns.data;
      });
    }
  }
  parameters() {
    return this._def.args;
  }
  returnType() {
    return this._def.returns;
  }
  args(...items) {
    return new _ZodFunction({
      ...this._def,
      args: ZodTuple.create(items).rest(ZodUnknown.create())
    });
  }
  returns(returnType) {
    return new _ZodFunction({
      ...this._def,
      returns: returnType
    });
  }
  implement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  strictImplement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  static create(args, returns, params) {
    return new _ZodFunction({
      args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
      returns: returns || ZodUnknown.create(),
      typeName: ZodFirstPartyTypeKind.ZodFunction,
      ...processCreateParams(params)
    });
  }
};
var ZodLazy = class extends ZodType {
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
};
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
var ZodLiteral = class extends ZodType {
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
};
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
var ZodEnum = class _ZodEnum extends ZodType {
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values, newDef = this._def) {
    return _ZodEnum.create(values, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values, newDef = this._def) {
    return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
};
ZodNativeEnum.create = (values, params) => {
  return new ZodNativeEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
var ZodPromise = class extends ZodType {
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
};
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
var ZodEffects = class extends ZodType {
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: (arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      },
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = (acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      };
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
};
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
var ZodOptional = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
var ZodNullable = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
var ZodDefault = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
};
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
var ZodCatch = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
};
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
var ZodNaN = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
};
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
var BRAND = /* @__PURE__ */ Symbol("zod_brand");
var ZodBranded = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
};
var ZodPipeline = class _ZodPipeline extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      };
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new _ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
};
var ZodReadonly = class extends ZodType {
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = (data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    };
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
function cleanParams(params, data) {
  const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
  const p2 = typeof p === "string" ? { message: p } : p;
  return p2;
}
function custom(check, _params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      const r = check(data);
      if (r instanceof Promise) {
        return r.then((r2) => {
          if (!r2) {
            const params = cleanParams(_params, data);
            const _fatal = params.fatal ?? fatal ?? true;
            ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
          }
        });
      }
      if (!r) {
        const params = cleanParams(_params, data);
        const _fatal = params.fatal ?? fatal ?? true;
        ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
      }
      return;
    });
  return ZodAny.create();
}
var late = {
  object: ZodObject.lazycreate
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = (cls, params = {
  message: `Input not instance of ${cls.name}`
}) => custom((data) => data instanceof cls, params);
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = () => stringType().optional();
var onumber = () => numberType().optional();
var oboolean = () => booleanType().optional();
var coerce = {
  string: ((arg) => ZodString.create({ ...arg, coerce: true })),
  number: ((arg) => ZodNumber.create({ ...arg, coerce: true })),
  boolean: ((arg) => ZodBoolean.create({
    ...arg,
    coerce: true
  })),
  bigint: ((arg) => ZodBigInt.create({ ...arg, coerce: true })),
  date: ((arg) => ZodDate.create({ ...arg, coerce: true }))
};
var NEVER = INVALID;

// packages/shared/src/contracts.js
var ApiOkSchema = external_exports.object({
  ok: external_exports.literal(true),
  code: external_exports.number().int(),
  message: external_exports.string().default("OK"),
  requestId: external_exports.string().min(1),
  // 缺失键会以 undefined 传入；字段级 refine 保证 data 必须存在，同时不破坏 discriminatedUnion。
  data: external_exports.unknown().refine((value) => value !== void 0, { message: "data is required" }),
  rawRef: external_exports.string().optional()
});
var ApiErrorSchema = external_exports.object({
  ok: external_exports.literal(false),
  code: external_exports.string().min(1),
  message: external_exports.string(),
  retryable: external_exports.boolean().default(false),
  requestId: external_exports.string().min(1),
  details: external_exports.record(external_exports.unknown()).nullish()
});
var ApiResultSchema = external_exports.discriminatedUnion("ok", [ApiOkSchema, ApiErrorSchema]);

// packages/shared/src/events.js
var EventTypeSchema = external_exports.enum([
  "comment.received",
  "comment.sent",
  "comment.failed",
  "dm.received",
  "dm.sent",
  "dm.failed",
  "mention.received",
  "dynamic.received",
  "dynamic.sent",
  "video.read",
  "profile.observed",
  "quota.changed",
  "risk.detected"
]);
var EVENT_TYPES = EventTypeSchema.options;
var EventEnvelopeSchema = external_exports.object({
  schemaVersion: external_exports.literal(1),
  eventId: external_exports.string().min(1),
  type: EventTypeSchema,
  source: external_exports.literal("bilibili"),
  occurredAt: external_exports.string().datetime({ offset: true }),
  receivedAt: external_exports.string().datetime({ offset: true }),
  actor: external_exports.object({
    uid: external_exports.string().min(1),
    nameHash: external_exports.string().optional()
  }),
  target: external_exports.object({
    kind: external_exports.enum(["video", "dynamic", "dm", "user", "live"]),
    oid: external_exports.string().min(1),
    bvid: external_exports.string().regex(/^BV[0-9A-Za-z]{10}$/).optional(),
    root: external_exports.string().optional(),
    parent: external_exports.string().optional(),
    type: external_exports.number().int().optional()
  }),
  payload: external_exports.record(external_exports.unknown()),
  dedupeKey: external_exports.string().min(1),
  traceId: external_exports.string().min(1),
  rawRef: external_exports.string().nullish()
}).refine((event) => Date.parse(event.receivedAt) >= Date.parse(event.occurredAt), {
  message: "receivedAt must not be earlier than occurredAt",
  path: ["receivedAt"]
});

// packages/shared/src/ids.js
import crypto from "node:crypto";

// packages/shared/src/errors.js
var BiliError = class extends Error {
  constructor(code, message, { retryable = false, details = null, cause = null } = {}) {
    super(message);
    this.name = "BiliError";
    this.code = code;
    this.retryable = retryable;
    this.details = details;
    this.cause = cause;
  }
};

// packages/shared/src/ids.js
function newId(prefix) {
  if (typeof prefix !== "string" || prefix.length === 0) {
    throw new BiliError("BAD_ID_PREFIX", "prefix must be a non-empty string");
  }
  return `${prefix}_${crypto.randomUUID()}`;
}
var newTraceId = () => newId("trace");
var newRequestId = () => newId("req");
function hashUid(uid) {
  return crypto.createHash("sha256").update(String(uid)).digest("hex").slice(0, 16);
}

// packages/shared/src/time.js
var TZ = "Asia/Shanghai";
var ISO_FORMAT = new Intl.DateTimeFormat("sv-SE", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit"
});
var DAY_FORMAT = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ });
function timestampSeconds(seconds) {
  const isNumber = typeof seconds === "number" && Number.isFinite(seconds);
  const isNumericString = typeof seconds === "string" && seconds.trim() !== "" && Number.isFinite(Number(seconds));
  if (!isNumber && !isNumericString) {
    throw new BiliError("BAD_TIMESTAMP", `Invalid timestamp: ${String(seconds)}`);
  }
  return Number(seconds);
}
function toIso(seconds) {
  const date = new Date(timestampSeconds(seconds) * 1e3);
  return ISO_FORMAT.format(date).replace(" ", "T") + "+08:00";
}

// packages/shared/src/wbi.js
import crypto2 from "node:crypto";
var MIXIN_KEY_ENC_TAB = Object.freeze([
  46,
  47,
  18,
  2,
  53,
  8,
  23,
  32,
  15,
  50,
  10,
  31,
  58,
  3,
  45,
  35,
  27,
  43,
  5,
  49,
  33,
  9,
  42,
  19,
  29,
  28,
  14,
  39,
  12,
  38,
  41,
  13,
  37,
  48,
  7,
  16,
  24,
  55,
  40,
  61,
  26,
  17,
  0,
  1,
  60,
  51,
  30,
  4,
  22,
  25,
  54,
  21,
  56,
  59,
  6,
  63,
  57,
  62,
  11,
  36,
  20,
  34,
  44,
  52
]);
var HEX_KEY = /^[0-9a-f]{32}$/i;
var keyOf = (url) => {
  try {
    const { pathname } = new URL(String(url), "https://i0.hdslb.com");
    return (pathname.split("/").at(-1) ?? "").split(".")[0];
  } catch {
    return "";
  }
};
function mixinKeyFrom(images) {
  const imgKey = keyOf(images?.img_url ?? "");
  const subKey = keyOf(images?.sub_url ?? "");
  if (!HEX_KEY.test(imgKey) || !HEX_KEY.test(subKey)) {
    throw new BiliError("WBI_KEY_INVALID", "WBI key pair must contain two 32-character hex keys");
  }
  const raw = imgKey + subKey;
  return MIXIN_KEY_ENC_TAB.map((i) => raw[i]).join("").slice(0, 32);
}
function signWbi(params, images, nowMs = Date.now()) {
  const key = mixinKeyFrom(images);
  const values = { ...params, wts: Math.floor(nowMs / 1e3) };
  delete values.w_rid;
  const clean = (value) => String(value).replace(/[!'()*]/g, "");
  const query = Object.keys(values).sort().map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(clean(values[k]))}`).join("&");
  const w_rid = crypto2.createHash("md5").update(query + key).digest("hex");
  return { ...values, w_rid, query: `${query}&w_rid=${w_rid}` };
}

// packages/bili-tools/src/cli-args.js
var BOOLEAN_FLAGS = /* @__PURE__ */ new Set([
  "json",
  "dry",
  "go",
  "check",
  "sessions",
  "messages",
  "unlike",
  "del",
  "unfollow",
  "login",
  "help"
]);
var VALUE_BOOLEAN_FLAGS = /* @__PURE__ */ new Set(["unlike", "del", "unfollow", "login"]);
function parseArgs(argv) {
  const [command, ...rest] = argv;
  const flags = {};
  const positional = [];
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (!token.startsWith("--")) {
      positional.push(token);
      continue;
    }
    const body = token.slice(2);
    const separator = body.indexOf("=");
    if (separator >= 0) {
      const key = body.slice(0, separator);
      const value = body.slice(separator + 1);
      if (BOOLEAN_FLAGS.has(key)) {
        if (value === "true") {
          flags[key] = true;
        } else if (value === "false") {
          flags[key] = false;
        } else {
          throw new BiliError("BAD_ARGUMENTS", `\u5E03\u5C14 flag --${key} \u53EA\u63A5\u53D7 true \u6216 false\uFF1A${value}`);
        }
      } else {
        flags[key] = value;
      }
      continue;
    }
    if (BOOLEAN_FLAGS.has(body)) {
      if (!VALUE_BOOLEAN_FLAGS.has(body)) {
        flags[body] = true;
        continue;
      }
      const next2 = rest[i + 1];
      if (next2 === "true" || next2 === "false") {
        flags[body] = next2 === "true";
        i += 1;
      } else if (next2 === void 0 || next2.startsWith("--")) {
        flags[body] = true;
      } else {
        throw new BiliError("BAD_ARGUMENTS", `\u5E03\u5C14 flag --${body} \u53EA\u63A5\u53D7 true \u6216 false\uFF1A${next2}`);
      }
      continue;
    }
    const next = rest[i + 1];
    if (next === void 0 || next.startsWith("--")) {
      flags[body] = true;
    } else {
      flags[body] = next;
      i += 1;
    }
  }
  return { command, flags, positional };
}

// packages/bili-tools/src/credentials.js
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
var CRED_PATH = process.env.BILI_CRED_PATH || path.join(os.homedir(), ".bili-ai", "credentials.json");
var hasValue = (value) => String(value ?? "").trim().length > 0;
function assertCredentialFields(cred) {
  if (!cred || typeof cred !== "object" || Array.isArray(cred) || !hasValue(cred.sessdata) || !hasValue(cred.bili_jct)) {
    throw new BiliError("BAD_CREDENTIALS", "\u51ED\u636E\u65E0\u6548\uFF1Asessdata \u548C bili_jct \u4E0D\u80FD\u4E3A\u7A7A");
  }
}
function readCredentials(file = CRED_PATH) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8").replace(/^﻿/, "");
  } catch (error) {
    const message = error.code === "ENOENT" ? "\u51ED\u636E\u6587\u4EF6\u4E0D\u5B58\u5728" : "\u51ED\u636E\u6587\u4EF6\u65E0\u6CD5\u8BFB\u53D6";
    throw new BiliError("NO_CREDENTIALS", message, { cause: error });
  }
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    throw new BiliError("NO_CREDENTIALS", "\u51ED\u636E\u6587\u4EF6\u65E0\u6CD5\u89E3\u6790", { cause: error });
  }
  if (!raw || typeof raw !== "object" || !hasValue(raw.sessdata) || !hasValue(raw.bili_jct)) {
    throw new BiliError("NO_CREDENTIALS", "\u51ED\u636E\u7F3A\u5C11 sessdata \u6216 bili_jct");
  }
  return {
    sessdata: String(raw.sessdata).trim(),
    bili_jct: String(raw.bili_jct).trim(),
    buvid3: String(raw.buvid3 ?? "").trim(),
    dede_user_id: String(raw.dede_user_id ?? raw.DedeUserID ?? "").trim()
  };
}
function writeCredentials(cred, file = CRED_PATH) {
  assertCredentialFields(cred);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(cred, null, 2), { mode: 384 });
}
function cookieHeader(cred) {
  assertCredentialFields(cred);
  return [
    `SESSDATA=${cred.sessdata}`,
    `bili_jct=${cred.bili_jct}`,
    cred.buvid3 ? `buvid3=${cred.buvid3}` : "",
    cred.dede_user_id ? `DedeUserID=${cred.dede_user_id}` : ""
  ].filter(Boolean).join("; ");
}

// packages/bili-tools/src/risk.js
var RISK_CODES = /* @__PURE__ */ new Set([-352, -412, -799, -509, -10403, 10031]);
function throwIfRisk(payload) {
  if (payload && RISK_CODES.has(Number(payload.code))) {
    throw new BiliError("RISK_CONTROL", `B\u7AD9\u98CE\u63A7 code=${payload.code} ${payload.message ?? ""}`, {
      retryable: true,
      details: { code: payload.code }
    });
  }
}

// packages/bili-tools/src/http-client.js
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
async function requestJson({
  url,
  method = "GET",
  params = null,
  form = null,
  json = null,
  cookie = "",
  referer = "https://www.bilibili.com/",
  fetchImpl = fetch,
  timeoutMs = 2e4
}) {
  const target = new URL(url);
  if (params) {
    target.search = Object.keys(params).map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k]))}`).join("&");
  }
  const headers = {
    "user-agent": UA,
    referer,
    accept: "application/json, text/plain, */*"
  };
  if (cookie) headers.cookie = cookie;
  let body;
  if (form) {
    body = new URLSearchParams(form).toString();
    headers["content-type"] = "application/x-www-form-urlencoded";
  }
  if (json !== null) {
    body = JSON.stringify(json);
    headers["content-type"] = "application/json";
  }
  let response;
  try {
    response = await fetchImpl(target, { method, headers, body, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    throw new BiliError("NETWORK", "\u8BF7\u6C42\u5931\u8D25\uFF08\u7F51\u7EDC\u5F02\u5E38\u6216\u8D85\u65F6\uFF09", { retryable: true, cause: error });
  }
  if (response.status === 412 || response.status === 429) {
    throw new BiliError("RISK_CONTROL", `HTTP ${response.status}`, { retryable: true });
  }
  let text;
  try {
    text = await response.text();
  } catch (error) {
    throw new BiliError("NETWORK", "\u8BFB\u53D6\u54CD\u5E94\u5931\u8D25", { retryable: true, cause: error });
  }
  if (!response.ok) {
    let payload2 = null;
    try {
      payload2 = JSON.parse(text);
    } catch {
      payload2 = null;
    }
    throw new BiliError("HTTP_ERROR", `HTTP ${response.status}`, {
      retryable: response.status >= 500,
      details: { status: response.status, payload: payload2 }
    });
  }
  let payload;
  try {
    payload = JSON.parse(text);
  } catch (error) {
    throw new BiliError("NON_JSON", `HTTP ${response.status} \u975E JSON`, { retryable: false, cause: error });
  }
  throwIfRisk(payload);
  return payload;
}

// packages/bili-tools/src/commands/auth.js
async function authStatus({ cookie, fetchImpl = fetch, requestId = newRequestId() }) {
  const nav = await requestJson({
    url: "https://api.bilibili.com/x/web-interface/nav",
    cookie,
    fetchImpl
  });
  const data = nav.data ?? {};
  if (nav.code !== 0 || !data.isLogin) {
    const error = new BiliError("NOT_LOGGED_IN", `\u672A\u767B\u5F55\uFF1Acode=${nav.code} ${nav.message ?? ""}`);
    error.requestId = requestId;
    throw error;
  }
  let wbiKeys = null;
  if (data.wbi_img) {
    try {
      wbiKeys = {
        imgKey: String(data.wbi_img.img_url).split("/").at(-1).split(".")[0],
        subKey: String(data.wbi_img.sub_url).split("/").at(-1).split(".")[0],
        mixinKey: mixinKeyFrom(data.wbi_img)
      };
    } catch {
      wbiKeys = null;
    }
  }
  return {
    ok: true,
    code: 0,
    message: "OK",
    requestId,
    data: {
      mid: data.mid,
      uname: data.uname,
      level: data.level_info?.current_level ?? null,
      wbiKeys
    }
  };
}

// packages/bili-tools/src/commands/qr-login.js
var import_qrcode = __toESM(require_lib(), 1);
import { setTimeout as delay } from "node:timers/promises";
var GENERATE = "https://passport.bilibili.com/x/passport-login/web/qrcode/generate";
var POLL = "https://passport.bilibili.com/x/passport-login/web/qrcode/poll";
var POLL_HEADERS = {
  "user-agent": UA,
  referer: "https://www.bilibili.com/"
};
var parseSetCookies = (headers) => {
  const cookies = {};
  for (const raw of headers.getSetCookie?.() ?? []) {
    const [pair] = raw.split(";");
    const separator = pair.indexOf("=");
    if (separator <= 0) continue;
    cookies[pair.slice(0, separator).trim()] = pair.slice(separator + 1).trim();
  }
  return cookies;
};
var writeChunk = (stream, chunk) => new Promise((resolve, reject) => {
  let settled = false;
  const finish = (error) => {
    if (settled) return;
    settled = true;
    if (error) reject(error);
    else resolve();
  };
  const onError = (error) => finish(error);
  if (typeof stream.once === "function") stream.once("error", onError);
  try {
    stream.write(chunk, (error) => {
      if (error) {
        setImmediate(() => stream.off?.("error", onError));
        finish(error);
      } else {
        stream.off?.("error", onError);
        finish();
      }
    });
  } catch (error) {
    stream.off?.("error", onError);
    finish(error);
  }
});
async function startQrLogin({ fetchImpl = fetch } = {}) {
  const data = await requestJson({ url: GENERATE, fetchImpl });
  if (data.code !== 0 || !data.data?.url || !data.data?.qrcode_key) {
    throw new BiliError("QR_GENERATE_FAILED", `\u7533\u8BF7\u4E8C\u7EF4\u7801\u5931\u8D25: ${data.code} ${data.message ?? ""}`);
  }
  return { url: data.data.url, qrcodeKey: data.data.qrcode_key };
}
async function renderQrToTerminal(url, stream = process.stdout) {
  if (typeof url !== "string" || url.trim() === "") {
    throw new BiliError("QR_RENDER_FAILED", "\u4E8C\u7EF4\u7801\u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A");
  }
  let text;
  try {
    text = await import_qrcode.default.toString(url, { type: "terminal", small: true });
  } catch (cause) {
    throw new BiliError("QR_RENDER_FAILED", "\u751F\u6210\u4E8C\u7EF4\u7801\u5931\u8D25", { cause });
  }
  try {
    await writeChunk(stream, text + "\n");
  } catch (cause) {
    throw new BiliError("QR_RENDER_FAILED", "\u8F93\u51FA\u4E8C\u7EF4\u7801\u5931\u8D25", { cause });
  }
}
async function pollQrLogin({
  qrcodeKey,
  fetchImpl = fetch,
  timeoutMs = 18e4,
  intervalMs = 1500,
  signal
} = {}) {
  if (typeof qrcodeKey !== "string" || qrcodeKey.trim() === "") {
    throw new BiliError("BAD_ARGUMENTS", "qrcodeKey \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32");
  }
  signal?.throwIfAborted();
  const timeoutResult = (lastCode2, error) => ({
    done: false,
    expired: false,
    timedOut: true,
    reason: "timeout",
    lastCode: lastCode2,
    error
  });
  if (!(timeoutMs > 0)) return timeoutResult(null, null);
  const started = Date.now();
  let lastError = null;
  let lastCode = null;
  while (true) {
    const remaining = timeoutMs - (Date.now() - started);
    if (remaining <= 0) break;
    const requestSignal = signal ? AbortSignal.any([signal, AbortSignal.timeout(Math.max(1, remaining))]) : AbortSignal.timeout(Math.max(1, remaining));
    try {
      const response = await fetchImpl(
        `${POLL}?qrcode_key=${encodeURIComponent(qrcodeKey)}`,
        { headers: POLL_HEADERS, signal: requestSignal }
      );
      signal?.throwIfAborted();
      if (response.status === 412 || response.status === 429) {
        throw new BiliError("RISK_CONTROL", `HTTP ${response.status}`, { retryable: true });
      }
      if (!response.ok) {
        throw new BiliError("HTTP_ERROR", `HTTP ${response.status}`, {
          retryable: response.status >= 500
        });
      }
      let payload;
      try {
        payload = await response.json();
      } catch (cause) {
        throw new BiliError("NON_JSON", "\u54CD\u5E94\u4E0D\u662F\u6709\u6548 JSON", { retryable: false, cause });
      }
      throwIfRisk(payload);
      lastCode = payload?.data?.code ?? null;
      if (lastCode === 0) {
        const cookies = parseSetCookies(response.headers);
        if (!cookies.SESSDATA || !cookies.bili_jct) {
          return { done: false, expired: false, reason: "no-cookies", payload };
        }
        return { done: true, reason: "success", cookies, payload };
      }
      if (lastCode === 86038) {
        return { done: false, expired: true, reason: "expired", payload };
      }
    } catch (error) {
      signal?.throwIfAborted();
      if (error instanceof BiliError && (error.code === "RISK_CONTROL" || error.code === "NON_JSON" || error.retryable === false)) {
        throw error;
      }
      lastError = error;
    }
    const remainingAfter = timeoutMs - (Date.now() - started);
    if (remainingAfter > 0) {
      await delay(Math.min(intervalMs, remainingAfter), void 0, { signal });
    }
  }
  return timeoutResult(lastCode, lastError?.message ?? null);
}

// packages/bili-tools/src/normalize.js
var KINDS = /* @__PURE__ */ new Set(["video", "dynamic"]);
var badComment = (field, message) => new BiliError("BAD_COMMENT", message, { details: { field } });
var trimmed = (value) => String(value).trim();
function requireNumeric(value, field) {
  const isNumber = typeof value === "number" && Number.isFinite(value);
  const isNumericString = typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value));
  if (!isNumber && !isNumericString) {
    throw badComment(field, `\u8BC4\u8BBA ${field} \u7F3A\u5931\u6216\u975E\u6CD5`);
  }
  return trimmed(value);
}
function normalizeComment(raw, { oid, bvid, type = 1, traceId, kind } = {}) {
  if (!raw || typeof raw !== "object") {
    throw badComment("comment", "\u8BC4\u8BBA\u6570\u636E\u7F3A\u5931\u6216\u975E\u6CD5");
  }
  const rpid = requireNumeric(raw.rpid_str ?? raw.rpid, "rpid");
  const oidValue = requireNumeric(oid, "oid");
  if (typeof traceId !== "string" || traceId.trim() === "") {
    throw badComment("traceId", "\u8BC4\u8BBA traceId \u7F3A\u5931\u6216\u975E\u6CD5");
  }
  const ctimeValue = raw.ctime;
  const ctime = Number(ctimeValue);
  if (typeof ctimeValue !== "number" && typeof ctimeValue !== "string" || trimmed(ctimeValue) === "" || !Number.isFinite(ctime) || ctime <= 0) {
    throw badComment("ctime", "\u8BC4\u8BBA ctime \u7F3A\u5931\u6216\u975E\u6CD5");
  }
  const mid = requireNumeric(raw.mid ?? raw.member?.mid, "mid");
  const targetKind = kind ?? (bvid ? "video" : "dynamic");
  if (!KINDS.has(targetKind)) {
    throw badComment("kind", `\u8BC4\u8BBA\u76EE\u6807\u7C7B\u578B\u975E\u6CD5\uFF1A${String(targetKind)}`);
  }
  const text = String(raw.content?.message ?? "").trim();
  const nowSec = Math.floor(Date.now() / 1e3);
  const likes = Number.isFinite(Number(raw.like)) ? Number(raw.like) : 0;
  return {
    schemaVersion: 1,
    eventId: newId("evt"),
    type: "comment.received",
    source: "bilibili",
    occurredAt: toIso(ctime),
    receivedAt: toIso(Math.max(nowSec, ctime)),
    actor: { uid: mid, nameHash: hashUid(mid) },
    target: {
      kind: targetKind,
      oid: oidValue,
      ...bvid ? { bvid } : {},
      root: String(raw.root ?? 0),
      parent: String(raw.parent ?? 0),
      type
    },
    payload: {
      rpid,
      text,
      likes,
      ctime
    },
    dedupeKey: `bilibili:comment:${oidValue}:${rpid}`,
    traceId,
    rawRef: null
  };
}

// packages/bili-tools/src/validate.js
var NUMERIC_STRING = /^\d+$/;
var BV_PATTERN = /^BV[0-9A-Za-z]{10}$/;
var badArgument = (field, message) => new BiliError("BAD_ARGUMENTS", message, { details: { field } });
function requirePositiveId(value, field) {
  if (typeof value === "string") {
    const trimmed2 = value.trim();
    if (!NUMERIC_STRING.test(trimmed2) || /^0+$/.test(trimmed2)) {
      throw badArgument(field, `${field} \u5FC5\u987B\u662F\u6B63\u6574\u6570\uFF1A${String(value)}`);
    }
    return trimmed2;
  }
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) {
    return String(value);
  }
  throw badArgument(field, `${field} \u5FC5\u987B\u662F\u6B63\u6574\u6570\uFF1A${String(value)}`);
}
function assertAllowedValue(value, field, allowed) {
  if (!allowed.has(value)) {
    throw badArgument(field, `${field} \u975E\u6CD5\uFF1A${String(value)}`);
  }
}
function assertBvid(bvid) {
  if (bvid === void 0 || bvid === null) return;
  if (typeof bvid !== "string" || !BV_PATTERN.test(bvid)) {
    throw badArgument("bvid", `bvid \u5FC5\u987B\u662F\u5408\u6CD5\u7684 BV \u53F7\uFF1A${String(bvid)}`);
  }
}
function assertPagination({ ps, pn }) {
  if (!Number.isInteger(ps) || ps < 1 || ps > 20) {
    throw badArgument("ps", `ps \u5FC5\u987B\u662F 1-20 \u7684\u6574\u6570\uFF1A${String(ps)}`);
  }
  if (!Number.isSafeInteger(pn) || pn < 1) {
    throw badArgument("pn", `pn \u5FC5\u987B\u662F\u5927\u4E8E\u7B49\u4E8E 1 \u7684\u6574\u6570\uFF1A${String(pn)}`);
  }
}

// packages/bili-tools/src/commands/comments.js
var SORTS = /* @__PURE__ */ new Set(["hot", "time"]);
function assertReadOptions({ sort, ps, pn }) {
  if (!SORTS.has(sort)) {
    throw new BiliError("BAD_ARGUMENTS", `sort \u5FC5\u987B\u662F hot \u6216 time\uFF1A${String(sort)}`);
  }
  if (!Number.isInteger(ps) || ps < 1 || ps > 20) {
    throw new BiliError("BAD_ARGUMENTS", `ps \u5FC5\u987B\u662F 1-20 \u7684\u6574\u6570\uFF1A${String(ps)}`);
  }
  if (!Number.isInteger(pn) || pn < 1) {
    throw new BiliError("BAD_ARGUMENTS", `pn \u5FC5\u987B\u662F\u5927\u4E8E\u7B49\u4E8E 1 \u7684\u6574\u6570\uFF1A${String(pn)}`);
  }
}
async function requestWithRequestId(params, requestId) {
  try {
    return await requestJson(params);
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) {
      error.requestId = requestId;
    }
    throw error;
  }
}
async function readVideoComments({ bvid, sort = "hot", ps = 20, pn = 1, cookie, fetchImpl = fetch }) {
  assertReadOptions({ sort, ps, pn });
  assertBvid(bvid);
  const requestId = newRequestId();
  const traceId = newTraceId();
  const view = await requestWithRequestId({
    url: "https://api.bilibili.com/x/web-interface/view",
    params: { bvid },
    cookie,
    fetchImpl
  }, requestId);
  if (view.code !== 0 || !view.data?.aid) {
    const error = new BiliError("VIDEO_INFO_FAILED", `\u89C6\u9891\u4FE1\u606F\u5931\u8D25\uFF1A${view.code} ${view.message ?? ""}`, {
      details: { code: view.code, message: view.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const aid = String(view.data.aid);
  const reply = await requestWithRequestId({
    url: "https://api.bilibili.com/x/v2/reply",
    params: { type: 1, oid: aid, sort: sort === "time" ? 0 : 2, ps, pn },
    cookie,
    fetchImpl
  }, requestId);
  if (reply.code !== 0) {
    const error = new BiliError("COMMENTS_FAILED", `\u8BC4\u8BBA\u8BFB\u53D6\u5931\u8D25\uFF1A${reply.code} ${reply.message ?? ""}`, {
      details: { code: reply.code, message: reply.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const replies = Array.isArray(reply.data?.replies) ? reply.data.replies : [];
  const events = [];
  let skipped = 0;
  for (const raw of replies) {
    try {
      events.push(normalizeComment(raw, { oid: aid, bvid, type: 1, traceId, kind: "video" }));
    } catch (error) {
      if (error?.code !== "BAD_COMMENT") throw error;
      skipped += 1;
    }
  }
  return { ok: true, code: 0, message: "OK", requestId, data: { aid, events, skipped } };
}

// packages/bili-tools/src/commands/popular.js
function normalizeVideo(raw) {
  if (!raw || typeof raw !== "object") return null;
  const bvid = String(raw.bvid ?? "").trim();
  if (!bvid) return null;
  return {
    bvid,
    aid: raw.aid === void 0 || raw.aid === null ? null : String(raw.aid),
    title: String(raw.title ?? "").trim(),
    desc: String(raw.desc ?? "").trim(),
    category: String(raw.tname ?? raw.category ?? "").trim(),
    reason: String(raw.rcmd_reason?.content ?? raw.rcmd_reason ?? raw.reason ?? "").trim(),
    owner: {
      mid: raw.owner?.mid === void 0 ? null : String(raw.owner.mid),
      name: String(raw.owner?.name ?? "").trim()
    },
    duration: Number.isFinite(Number(raw.duration)) ? Number(raw.duration) : null,
    pubdate: Number.isFinite(Number(raw.pubdate)) ? Number(raw.pubdate) : null,
    view: Number.isFinite(Number(raw.stat?.view)) ? Number(raw.stat.view) : null
  };
}
async function readPopular({ ps = 20, pn = 1, cookie, fetchImpl = fetch } = {}) {
  if (!Number.isInteger(ps) || ps < 1 || ps > 50) {
    throw new BiliError("BAD_ARGUMENTS", `ps \u5FC5\u987B\u662F 1-50 \u7684\u6574\u6570\uFF1A${String(ps)}`, { details: { field: "ps" } });
  }
  if (!Number.isInteger(pn) || pn < 1) {
    throw new BiliError("BAD_ARGUMENTS", `pn \u5FC5\u987B\u662F\u5927\u4E8E\u7B49\u4E8E 1 \u7684\u6574\u6570\uFF1A${String(pn)}`, { details: { field: "pn" } });
  }
  const requestId = newRequestId();
  let payload;
  try {
    payload = await requestJson({
      url: "https://api.bilibili.com/x/web-interface/popular",
      params: { ps, pn },
      cookie,
      fetchImpl
    });
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) error.requestId = requestId;
    throw error;
  }
  if (payload?.code !== 0) {
    const error = new BiliError("POPULAR_FAILED", `\u70ED\u95E8\u89C6\u9891\u8BFB\u53D6\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const videos = (Array.isArray(payload.data?.list) ? payload.data.list : []).map(normalizeVideo).filter(Boolean);
  return { ok: true, code: 0, message: "OK", requestId, data: { videos } };
}

// packages/bili-tools/src/commands/watch.js
import fs2 from "node:fs";
import os2 from "node:os";
import path2 from "node:path";
import { execFileSync } from "node:child_process";
var UA2 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36";
var DEFAULT_MAX_CHARS = 8e3;
var DEFAULT_FRAMES = 6;
var FRAME_RATIOS = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85];
var SUBTITLE_PREFERENCE = ["zh-CN", "zh-Hans", "ai-zh", "zh", "ai-en"];
var GLM_ENDPOINT = "https://open.bigmodel.cn/api/paas/v4/chat/completions";
var AGNES_DEFAULT_BASE = "https://apihub.agnes-ai.com/v1";
var VISION_PROMPT = "\u8FD9\u662F\u4E00\u6BB5 B \u7AD9\u89C6\u9891\u6309\u65F6\u95F4\u987A\u5E8F\u62BD\u53D6\u7684\u82E5\u5E72\u753B\u9762\u3002\u53EA\u6839\u636E\u753B\u9762\u63CF\u8FF0\u573A\u666F\u3001\u4EBA\u7269\u3001\u52A8\u4F5C\u3001\u5C4F\u5E55\u4E0A\u7684\u6587\u5B57\uFF1B\u4E0D\u8981\u63A8\u6D4B\u5267\u60C5\u3002\u7528\u4E2D\u6587\u56DE\u7B54\uFF0C200 \u5B57\u4EE5\u5185\u3002";
function assertPositiveInt(value, name, max) {
  if (!Number.isInteger(value) || value < 1 || max !== void 0 && value > max) {
    throw new BiliError("BAD_ARGUMENTS", `${name} \u5FC5\u987B\u662F 1${max === void 0 ? "" : `-${max}`} \u7684\u6574\u6570\uFF1A${String(value)}`);
  }
}
function normalizeView(data, bvid) {
  return {
    bvid,
    aid: data?.aid === void 0 ? null : String(data.aid),
    cid: data?.cid === void 0 ? null : String(data.cid),
    title: String(data?.title ?? "").trim(),
    desc: String(data?.desc ?? "").trim(),
    duration: Number.isFinite(Number(data?.duration)) ? Number(data.duration) : 0,
    pubdate: Number.isFinite(Number(data?.pubdate)) ? Number(data.pubdate) : null,
    pic: String(data?.pic ?? "").trim() || null,
    owner: {
      mid: data?.owner?.mid === void 0 ? null : String(data.owner.mid),
      name: String(data?.owner?.name ?? "").trim()
    },
    stat: {
      view: Number.isFinite(Number(data?.stat?.view)) ? Number(data.stat.view) : null,
      like: Number.isFinite(Number(data?.stat?.like)) ? Number(data.stat.like) : null
    },
    pages: Array.isArray(data?.pages) ? data.pages.length : null
  };
}
function pickSubtitle(player, lang) {
  const subtitles = (Array.isArray(player?.subtitle?.subtitles) ? player.subtitle.subtitles : []).filter((item) => String(item?.subtitle_url ?? "").trim() !== "");
  if (subtitles.length === 0) return null;
  const wanted = String(lang ?? "").trim();
  if (wanted) {
    const exact = subtitles.find((item) => item.lan === wanted);
    if (exact) return exact;
  }
  for (const code of SUBTITLE_PREFERENCE) {
    const found = subtitles.find((item) => item.lan === code);
    if (found) return found;
  }
  return subtitles[0] ?? null;
}
function subtitleUrl(value) {
  const url = String(value ?? "").trim();
  if (url === "") return "";
  return url.startsWith("//") ? `https:${url}` : url;
}
async function readSubtitle({ player, maxChars, lang, cookie, fetchImpl }) {
  const subtitle = pickSubtitle(player, lang);
  if (!subtitle) return { available: false, reason: "no-subtitle" };
  const url = subtitleUrl(subtitle.subtitle_url);
  if (url === "") return { available: false, reason: "no-subtitle-url" };
  let payload;
  try {
    const response = await fetchImpl(url, {
      headers: { "user-agent": UA2, referer: "https://www.bilibili.com/", ...cookie ? { cookie } : {} },
      signal: AbortSignal.timeout(2e4)
    });
    if (!response.ok) return { available: false, reason: `subtitle-http-${response.status}`, lang: subtitle.lan };
    payload = await response.json();
  } catch (error) {
    return { available: false, reason: String(error?.message ?? error).slice(0, 120), lang: subtitle.lan };
  }
  const body = Array.isArray(payload?.body) ? payload.body : [];
  let text = "";
  let totalChars = 0;
  let truncated = false;
  for (const line of body) {
    const content = String(line?.content ?? "").trim();
    if (content === "") continue;
    totalChars += content.length;
    if (text.length + content.length > maxChars) {
      truncated = true;
      continue;
    }
    text += `${content}
`;
  }
  return {
    available: text.trim() !== "",
    lang: subtitle.lan,
    lanDoc: subtitle.lan_doc ?? null,
    chars: text.trim().length,
    totalChars,
    truncated,
    text: text.trim()
  };
}
async function readComments({ aid, limit, cookie, fetchImpl }) {
  if (limit <= 0) return [];
  try {
    const payload = await requestJson({
      url: "https://api.bilibili.com/x/v2/reply",
      params: { type: 1, oid: String(aid), sort: 2, ps: limit, pn: 1 },
      cookie,
      fetchImpl
    });
    if (payload?.code !== 0) return [];
    return (Array.isArray(payload.data?.replies) ? payload.data.replies : []).map((row) => ({
      text: String(row?.content?.message ?? "").trim(),
      likes: Number.isFinite(Number(row?.like)) ? Number(row.like) : 0,
      uname: String(row?.member?.uname ?? "").trim()
    })).filter((row) => row.text !== "").slice(0, limit);
  } catch {
    return [];
  }
}
function streamCandidates(videos) {
  return (Array.isArray(videos) ? videos : []).filter((stream) => String(stream?.codecs ?? "").startsWith("avc")).filter((stream) => {
    try {
      return /bilivideo\.com$/.test(new URL(stream.baseUrl || stream.base_url).host);
    } catch {
      return false;
    }
  }).sort((a, b) => {
    const rank = (stream) => stream.id === 64 ? 0 : stream.id === 80 ? 1 : stream.id === 32 ? 2 : 3;
    return rank(a) - rank(b);
  });
}
function frameTimes(duration, count) {
  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 60;
  const times = [];
  for (let i = 0; i < count; i += 1) {
    const ratio = FRAME_RATIOS[Math.min(i, FRAME_RATIOS.length - 1)];
    const at = Math.max(0.5, Math.round(safeDuration * ratio * 10) / 10);
    if (!times.includes(at)) times.push(at);
  }
  return times;
}
function extractFrames({ video, videos, count = DEFAULT_FRAMES, bvid, cookie, ffmpeg = "ffmpeg" } = {}) {
  const candidates = streamCandidates(videos);
  if (candidates.length === 0) return { frames: [], error: "no-video-stream" };
  const times = frameTimes(video?.duration, count);
  const dir = fs2.mkdtempSync(path2.join(os2.tmpdir(), "bili-watch-"));
  const headers = `Referer: https://www.bilibili.com/video/${bvid}\r
User-Agent: ${UA2}\r
${cookie ? `Cookie: ${cookie}\r
` : ""}`;
  let lastError = null;
  for (const stream of candidates) {
    const url = stream.baseUrl || stream.base_url;
    const frames = [];
    try {
      for (const [index, at] of times.entries()) {
        const file = path2.join(dir, `frame-${index}.jpg`);
        execFileSync(ffmpeg, [
          "-hide_banner",
          "-loglevel",
          "error",
          "-y",
          "-headers",
          headers,
          "-ss",
          String(at),
          "-i",
          url,
          "-frames:v",
          "1",
          "-vf",
          "scale=640:-2",
          "-q:v",
          "3",
          file
        ], { timeout: 6e4, stdio: ["ignore", "ignore", "pipe"] });
        frames.push({ at, path: file, base64: fs2.readFileSync(file).toString("base64") });
      }
      return { frames, dir };
    } catch (error) {
      lastError = String(error?.stderr ?? error?.message ?? error);
      for (const frame of frames) {
        try {
          fs2.rmSync(frame.path, { force: true });
        } catch {
        }
      }
    }
  }
  try {
    fs2.rmSync(dir, { recursive: true, force: true });
  } catch {
  }
  return { frames: [], error: String(lastError ?? "frame-extraction-failed").slice(-300) };
}
async function tryVisionProvider({ label, endpoint, key, model, content, timeoutMs, fetchImpl }) {
  if (!key) return { ok: false, label, model, reason: "no-key" };
  const started = Date.now();
  try {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 500, messages: [{ role: "user", content }] }),
      signal: AbortSignal.timeout(timeoutMs)
    });
    const text = await response.text();
    if (!response.ok) {
      return { ok: false, label, model, status: response.status, ms: Date.now() - started, reason: text.slice(0, 160) };
    }
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      return { ok: false, label, model, status: response.status, ms: Date.now() - started, reason: "non-json" };
    }
    const output = payload?.choices?.[0]?.message?.content;
    if (typeof output !== "string" || output.trim() === "") {
      return { ok: false, label, model, status: response.status, ms: Date.now() - started, reason: "empty-content" };
    }
    return { ok: true, label, model, ms: Date.now() - started, text: output.trim() };
  } catch (error) {
    return { ok: false, label, model, ms: Date.now() - started, reason: String(error?.message ?? error).slice(0, 160) };
  }
}
function visionContent(frames) {
  const content = [{
    type: "text",
    text: `${VISION_PROMPT}
\u753B\u9762\u65F6\u95F4\uFF08\u79D2\uFF09\uFF1A${frames.map((frame) => frame.at).join("\u3001")}`
  }];
  for (const frame of frames) {
    content.push({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${frame.base64}` } });
  }
  return content;
}
function visionResult(result, frames, attempts) {
  return {
    available: true,
    provider: result.label,
    model: result.model,
    latencyMs: result.ms,
    description: result.text,
    frameCount: frames.length,
    frameTimes: frames.map((frame) => frame.at),
    attempts
  };
}
async function visionAnalyze({ frames = [], env = process.env, fetchImpl = fetch } = {}) {
  if (!Array.isArray(frames) || frames.length === 0) {
    return { available: false, reason: "no-frames", attempts: [] };
  }
  const attempts = [];
  const glmFrames = frames.slice(0, 9);
  const glm = await tryVisionProvider({
    label: "zhipu",
    endpoint: GLM_ENDPOINT,
    key: env.ZHIPU_API_KEY,
    model: env.ZHIPU_VISION_MODEL || "glm-4.6v-flash",
    content: visionContent(glmFrames),
    timeoutMs: Number(env.VISION_GLM_TIMEOUT_MS) || 12e3,
    fetchImpl
  });
  attempts.push(glm);
  if (glm.ok) return visionResult(glm, glmFrames, attempts);
  const agnesBase = String(env.AGNES_BASE_URL || AGNES_DEFAULT_BASE).replace(/\/+$/, "");
  for (const [model, maxImages] of [["agnes-3.0-flash", 5], ["agnes-2.5-flash", 8]]) {
    const used = frames.slice(0, maxImages);
    const result = await tryVisionProvider({
      label: "agnes",
      endpoint: `${agnesBase}/chat/completions`,
      key: env.AGNES_API_KEY,
      model,
      content: visionContent(used),
      timeoutMs: Number(env.VISION_AGNES_TIMEOUT_MS) || 2e4,
      fetchImpl
    });
    attempts.push(result);
    if (result.ok) return visionResult(result, used, attempts);
  }
  return { available: false, reason: "all-providers-failed", attempts };
}
async function readPlayer({ video, bvid, cookie, fetchImpl }) {
  try {
    const nav = await requestJson({ url: "https://api.bilibili.com/x/web-interface/nav", cookie, fetchImpl });
    const images = nav?.data?.wbi_img;
    if (images?.img_url && images?.sub_url) {
      const signed = signWbi({ aid: video.aid, cid: video.cid, bvid }, images);
      const payload = await requestJson({
        url: "https://api.bilibili.com/x/player/wbi/v2",
        params: { aid: signed.aid, cid: signed.cid, bvid: signed.bvid, wts: signed.wts, w_rid: signed.w_rid },
        cookie,
        fetchImpl
      });
      const subtitles = payload?.data?.subtitle?.subtitles;
      if (payload?.code === 0 && Array.isArray(subtitles) && subtitles.some((item) => item.subtitle_url)) {
        return payload.data;
      }
    }
  } catch {
  }
  try {
    const payload = await requestJson({
      url: "https://api.bilibili.com/x/player/v2",
      params: { aid: video.aid, cid: video.cid, bvid },
      cookie,
      fetchImpl
    });
    if (payload?.code === 0) return payload.data;
  } catch {
  }
  return null;
}
async function watchVideo({
  bvid,
  cookie,
  maxChars = DEFAULT_MAX_CHARS,
  commentLimit = 5,
  lang = "",
  visual = false,
  frames = DEFAULT_FRAMES,
  env = process.env,
  fetchImpl = fetch,
  extractFramesImpl = extractFrames,
  visionImpl = visionAnalyze,
  ffmpeg = "ffmpeg"
} = {}) {
  assertBvid(bvid);
  assertPositiveInt(maxChars, "maxChars", 3e4);
  if (!Number.isInteger(commentLimit) || commentLimit < 0 || commentLimit > 20) {
    throw new BiliError("BAD_ARGUMENTS", `commentLimit \u5FC5\u987B\u662F 0-20 \u7684\u6574\u6570\uFF1A${String(commentLimit)}`);
  }
  assertPositiveInt(frames, "frames", 9);
  const requestId = newRequestId();
  let viewPayload;
  try {
    viewPayload = await requestJson({
      url: "https://api.bilibili.com/x/web-interface/view",
      params: { bvid },
      cookie,
      fetchImpl
    });
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) error.requestId = requestId;
    throw error;
  }
  if (viewPayload?.code !== 0 || !viewPayload.data) {
    const error = new BiliError("VIDEO_INFO_FAILED", `\u89C6\u9891\u4FE1\u606F\u5931\u8D25\uFF1A${viewPayload?.code ?? "null"} ${viewPayload?.message ?? ""}`, {
      details: { code: viewPayload?.code ?? null, message: viewPayload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const video = normalizeView(viewPayload.data, bvid);
  const player = await readPlayer({ video, bvid, cookie, fetchImpl });
  const subtitle = await readSubtitle({ player, maxChars, lang, cookie, fetchImpl });
  const comments = await readComments({ aid: video.aid, limit: commentLimit, cookie, fetchImpl });
  let visualResult = { available: false, reason: visual ? "not-run" : "disabled" };
  if (visual && video.cid) {
    try {
      const play = await requestJson({
        url: "https://api.bilibili.com/x/player/playurl",
        params: { bvid, cid: video.cid, qn: 64, fnval: 16, fourk: 0 },
        cookie,
        fetchImpl
      });
      if (play?.code !== 0) {
        visualResult = { available: false, reason: `playurl-${play?.code ?? "null"}` };
      } else {
        const extracted = extractFramesImpl({
          video,
          videos: play.data?.dash?.video,
          count: frames,
          bvid,
          cookie,
          ffmpeg
        });
        if (!extracted || !Array.isArray(extracted.frames) || extracted.frames.length === 0) {
          visualResult = { available: false, reason: extracted?.error ?? "no-frames" };
        } else {
          try {
            visualResult = await visionImpl({ frames: extracted.frames, env, fetchImpl });
          } finally {
            try {
              fs2.rmSync(extracted.dir, { recursive: true, force: true });
            } catch {
            }
          }
        }
      }
    } catch (error) {
      visualResult = { available: false, reason: String(error?.message ?? error).slice(0, 160) };
    }
  }
  return {
    ok: true,
    code: 0,
    message: "OK",
    requestId,
    data: {
      video,
      subtitle,
      comments,
      visual: visualResult,
      watchedAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  };
}

// packages/bili-tools/src/commands/watch-deep.js
import fs3 from "node:fs";
import path3 from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
var execFileP = promisify(execFile);
var GOPEED_URL = process.env.GOPEED_API_URL || "http://127.0.0.1:9999";
var GOPEED_TOKEN_FILE = process.env.GOPEED_TOKEN_FILE || "/var/lib/gopeed/api-token.txt";
var DEFAULT_MEDIA_DIR = process.env.WHALE_MEDIA_DIR || "/var/lib/dsh/whale-bili/media";
var MAX_DURATION_FOR_DEEP = 1800;
function gopeedToken() {
  try {
    return fs3.readFileSync(GOPEED_TOKEN_FILE, "utf8").trim();
  } catch {
    return process.env.GOPEED_TOKEN || "";
  }
}
async function gopeed(method, urlPath, body, timeoutMs = 3e4) {
  const headers = { "content-type": "application/json" };
  const token = gopeedToken();
  if (token) headers["x-api-token"] = token;
  let response;
  try {
    response = await fetch(`${GOPEED_URL}${urlPath}`, {
      method,
      headers,
      body: body === void 0 ? void 0 : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    throw new BiliError("GOPEED_UNAVAILABLE", `\u8FDE\u4E0D\u4E0A Gopeed\uFF1A${String(error?.message ?? error).slice(0, 120)}`, { retryable: true });
  }
  const payload = await response.json().catch(() => null);
  if (!payload || payload.code !== 0) {
    throw new BiliError("GOPEED_ERROR", `Gopeed ${method} ${urlPath} \u5931\u8D25\uFF1A${payload?.code ?? response.status} ${String(payload?.msg ?? "").slice(0, 120)}`);
  }
  return payload.data;
}
async function downloadWithGopeed({ bvid, timeoutMs = 3e5, pollMs = 1500 } = {}) {
  const started = Date.now();
  const url = `https://www.bilibili.com/video/${bvid}`;
  const resolved = await gopeed("POST", "/api/v1/resolve", { req: { url } }, 6e4);
  const files = Array.isArray(resolved?.res?.files) ? resolved.res.files : [];
  if (files.length === 0) throw new BiliError("GOPEED_RESOLVE_EMPTY", "Gopeed \u6CA1\u89E3\u6790\u51FA\u6587\u4EF6");
  const file = files.find((item) => /\.mp4$/i.test(String(item?.name ?? ""))) ?? files[0];
  const quality = String(file?.req?.labels?.resolution ?? "");
  const name = String(file?.name || `${bvid}.mp4`);
  const taskId = await gopeed("POST", "/api/v1/tasks", { req: file.req, opts: { name, path: "" } }, 3e4);
  let task = null;
  for (; ; ) {
    await new Promise((resolve) => setTimeout(resolve, pollMs));
    task = await gopeed("GET", `/api/v1/tasks/${encodeURIComponent(String(taskId))}`);
    const status = String(task?.status ?? "");
    if (status === "done") break;
    if (status === "error") throw new BiliError("GOPEED_DOWNLOAD_ERROR", `Gopeed \u4E0B\u8F7D\u5931\u8D25\uFF1A${String(task?.error ?? task?.message ?? "unknown").slice(0, 120)}`);
    if (Date.now() - started > timeoutMs) throw new BiliError("GOPEED_TIMEOUT", `Gopeed \u4E0B\u8F7D\u8D85\u65F6\uFF08${Math.round(timeoutMs / 1e3)}s\uFF09`, { retryable: true });
  }
  const dir = String(task?.meta?.opts?.path || "");
  const fileName = String(task?.name || name);
  const filePath = dir ? path3.join(dir, fileName) : fileName;
  let sizeBytes = 0;
  try {
    sizeBytes = fs3.statSync(filePath).size;
  } catch {
  }
  return { taskId, filePath, sizeBytes, quality, downloadMs: Date.now() - started, mp4File: fileName };
}
async function ffprobeJson(file, ffprobe = "ffprobe") {
  try {
    const { stdout } = await execFileP(ffprobe, ["-v", "error", "-show_entries", "format=duration,size", "-show_entries", "stream=codec_type,width,height,codec_name", "-of", "json", file], { timeout: 3e4 });
    return JSON.parse(stdout);
  } catch {
    return null;
  }
}
async function sceneTimes(file, ffmpeg, limit = 1200) {
  try {
    const { stderr } = await execFileP(ffmpeg, ["-hide_banner", "-skip_frame", "nokey", "-i", file, "-t", String(limit), "-vf", "scale=320:180,select='gt(scene,0.35)',showinfo", "-an", "-vsync", "vfr", "-f", "null", "-"], { timeout: 6e4, maxBuffer: 8 * 1024 * 1024 });
    const times = [];
    for (const line of String(stderr).split("\n")) {
      const m = line.match(/pts_time:\s*([0-9.]+)/);
      if (m) times.push(Number(m[1]));
    }
    return times.filter((t) => Number.isFinite(t));
  } catch {
    return [];
  }
}
function pickFrameTimes(duration, scenes, count = 9) {
  const times = [];
  const pushUnique = (t) => {
    if (!Number.isFinite(t) || t < 0 || t >= duration) return;
    if (times.some((x) => Math.abs(x - t) < 3)) return;
    times.push(Math.round(t * 10) / 10);
  };
  if (scenes.length > 0) {
    const picks = Math.min(3, scenes.length);
    for (let i = 0; i < picks; i += 1) pushUnique(scenes[Math.floor((i + 0.5) * scenes.length / picks)]);
  }
  const need = count - times.length;
  for (let i = 0; i < need * 2 && times.length < count; i += 1) pushUnique(duration * (i + 0.5) / (need * 2));
  return times.slice(0, count).sort((a, b) => a - b);
}
async function extractFrames2({ file, duration, scenes, dir, ffmpeg = "ffmpeg" }) {
  const times = pickFrameTimes(duration, scenes, 9);
  const frameDir = path3.join(dir, "frames");
  fs3.mkdirSync(frameDir, { recursive: true });
  const shots = [];
  for (let i = 0; i < times.length; i += 1) {
    const out = path3.join(frameDir, `${String(i + 1).padStart(2, "0")}.jpg`);
    try {
      await execFileP(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error", "-ss", String(times[i]), "-i", file, "-frames:v", "1", "-vf", "scale=640:360", "-q:v", "4", out], { timeout: 3e4 });
      if (fs3.existsSync(out)) shots.push({ at: times[i], file: out, base64: fs3.readFileSync(out).toString("base64") });
    } catch {
    }
  }
  let sheet = null;
  if (shots.length > 0) {
    const first = path3.join(frameDir, "01.jpg");
    for (let i = 0; i < shots.length; i += 1) {
      const from = shots[i].file;
      const to = path3.join(frameDir, `${String(i + 1).padStart(2, "0")}.jpg`);
      if (from !== to) fs3.renameSync(from, to);
    }
    sheet = path3.join(dir, "sheet.jpg");
    try {
      await execFileP(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error", "-framerate", "1", "-i", path3.join(frameDir, "%02d.jpg"), "-vf", "tile=3x3", "-frames:v", "1", "-q:v", "4", sheet], { timeout: 3e4 });
      if (!fs3.existsSync(sheet)) sheet = null;
    } catch {
      sheet = null;
    }
  }
  return { count: shots.length, times: shots.map((s) => s.at), sheet, frameDir, list: shots };
}
function decodeXml(text) {
  return String(text).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}
function parseDanmaku(xml) {
  const rows = [];
  const re = /<d p="([^"]*)">([\s\S]*?)<\/d>/g;
  let m;
  while ((m = re.exec(String(xml ?? ""))) !== null) {
    const parts = String(m[1]).split(",");
    const at = Number(parts[0]);
    const text = decodeXml(m[2]).trim();
    if (Number.isFinite(at) && text !== "") rows.push({ at, text });
  }
  return rows;
}
function summarizeDanmaku(rows, duration, { bucketSec = 30, topPerBucket = 4 } = {}) {
  const total = rows.length;
  if (total === 0) return { total: 0, buckets: [], top: [] };
  const buckets = /* @__PURE__ */ new Map();
  const freq = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const key = Math.floor(row.at / bucketSec);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(row.text);
    if (row.text.length >= 2 && row.text.length <= 30) freq.set(row.text, (freq.get(row.text) ?? 0) + 1);
  }
  const out = [];
  for (const [key, texts] of buckets) {
    const counter = /* @__PURE__ */ new Map();
    for (const text of texts) counter.set(text, (counter.get(text) ?? 0) + 1);
    const top2 = [...counter.entries()].sort((a, b) => b[1] - a[1]).slice(0, topPerBucket).map(([text, n]) => ({ text: text.slice(0, 30), n }));
    out.push({ start: key * bucketSec, end: Math.min(duration || (key + 1) * bucketSec, (key + 1) * bucketSec), count: texts.length, top: top2 });
  }
  out.sort((a, b) => b.count - a.count);
  const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([text, n]) => ({ text: text.slice(0, 30), n }));
  return { total, buckets: out.slice(0, 8), top };
}
async function fetchDanmaku({ cid, cookie, fetchImpl = fetch }) {
  if (!cid) return { total: 0, buckets: [], top: [] };
  try {
    const headers = { "user-agent": UA, referer: "https://www.bilibili.com/" };
    if (cookie) headers.cookie = cookie;
    const response = await fetchImpl(`https://api.bilibili.com/x/v1/dm/list.so?oid=${encodeURIComponent(String(cid))}`, { headers, signal: AbortSignal.timeout(2e4) });
    if (!response.ok) return { total: 0, buckets: [], top: [], error: `http-${response.status}` };
    const xml = await response.text();
    return summarizeDanmaku(parseDanmaku(xml), 0);
  } catch (error) {
    return { total: 0, buckets: [], top: [], error: String(error?.message ?? error).slice(0, 80) };
  }
}
async function audioAnalyze({ file, ffmpeg = "ffmpeg" }) {
  let meanVolume = null;
  let maxVolume = null;
  let silence = 0;
  try {
    const { stderr } = await execFileP(ffmpeg, ["-hide_banner", "-vn", "-i", file, "-af", "volumedetect", "-f", "null", "-"], { timeout: 6e4, maxBuffer: 4 * 1024 * 1024 });
    const mean = String(stderr).match(/mean_volume:\s*(-?[0-9.]+)\s*dB/);
    const max = String(stderr).match(/max_volume:\s*(-?[0-9.]+)\s*dB/);
    if (mean) meanVolume = Number(mean[1]);
    if (max) maxVolume = Number(max[1]);
  } catch {
  }
  try {
    const { stderr } = await execFileP(ffmpeg, ["-hide_banner", "-vn", "-i", file, "-af", "silencedetect=noise=-35dB:d=1", "-f", "null", "-"], { timeout: 6e4, maxBuffer: 4 * 1024 * 1024 });
    const lines = String(stderr).split("\n");
    for (const line of lines) {
      const m = line.match(/silence_duration:\s*([0-9.]+)/);
      if (m) silence += Number(m[1]);
    }
  } catch {
  }
  return { meanVolume, maxVolume, silenceSec: Math.round(silence * 10) / 10 };
}
async function timedSubtitle({ bvid, cid, cookie, fetchImpl = fetch }) {
  try {
    const player = await requestJson({
      url: "https://api.bilibili.com/x/player/v2",
      params: { bvid, cid: String(cid) },
      cookie,
      fetchImpl
    });
    const subs = (player?.data?.subtitle?.subtitles ?? []).filter((item) => String(item?.subtitle_url ?? "").trim() !== "");
    if (subs.length === 0) return { available: false, reason: "no-subtitle" };
    const wanted = subs.find((s) => /zh/i.test(String(s.lan ?? ""))) ?? subs[0];
    const url = String(wanted.subtitle_url).startsWith("//") ? `https:${wanted.subtitle_url}` : String(wanted.subtitle_url);
    const response = await fetchImpl(url, { headers: { "user-agent": UA, referer: "https://www.bilibili.com/", ...cookie ? { cookie } : {} }, signal: AbortSignal.timeout(2e4) });
    if (!response.ok) return { available: false, reason: `subtitle-http-${response.status}` };
    const payload = await response.json();
    const body = Array.isArray(payload?.body) ? payload.body : [];
    const lines = [];
    for (const line of body) {
      const content = String(line?.content ?? "").trim();
      if (content === "") continue;
      const from = Number(line?.from ?? 0);
      const mm = Math.floor(from / 60);
      const ss = Math.floor(from % 60);
      lines.push(`[${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}] ${content}`);
    }
    const text = lines.join("\n").slice(0, 4e3);
    return { available: text !== "", lang: wanted.lan ?? null, chars: text.length, text };
  } catch (error) {
    return { available: false, reason: String(error?.message ?? error).slice(0, 80) };
  }
}
async function watchDeep({
  bvid,
  cookie,
  ffmpeg = "ffmpeg",
  ffprobe = "ffprobe",
  mediaDir = DEFAULT_MEDIA_DIR,
  keepVideo = false,
  timeoutMs = 3e5,
  maxDurationSec = 0,
  fetchImpl = fetch
} = {}) {
  const requestId = newRequestId();
  if (!/^BV[0-9A-Za-z]{10}$/.test(String(bvid ?? ""))) {
    throw new BiliError("BAD_ARGUMENTS", `bvid \u4E0D\u5408\u6CD5\uFF1A${String(bvid)}`, { details: { field: "bvid" } });
  }
  const base = await watchVideo({ bvid, cookie, visual: false, commentLimit: 10, fetchImpl });
  const video = base.data.video;
  const duration = Number(video.duration) || 0;
  if (Number(maxDurationSec) > 0 && duration > Number(maxDurationSec)) {
    throw new BiliError("VIDEO_TOO_LONG", `\u89C6\u9891 ${Math.round(duration / 60)} \u5206\u949F\u8D85\u8FC7 ${Math.round(Number(maxDurationSec) / 60)} \u5206\u949F\uFF0C\u5148\u4E0D\u770B\u4E86`, { details: { duration, maxDurationSec: Number(maxDurationSec) } });
  }
  const download = await downloadWithGopeed({ bvid, timeoutMs });
  const outDir = path3.join(mediaDir, "frames", bvid);
  fs3.mkdirSync(outDir, { recursive: true });
  try {
    const probe = await ffprobeJson(download.filePath, ffprobe);
    const streams = Array.isArray(probe?.streams) ? probe.streams : [];
    const videoStream = streams.find((s) => s.codec_type === "video");
    const hasAudio = streams.some((s) => s.codec_type === "audio");
    const realDuration = Number(probe?.format?.duration) || duration;
    const subtitle = await timedSubtitle({ bvid, cid: video.cid, cookie, fetchImpl });
    const danmaku = await fetchDanmaku({ cid: video.cid, cookie, fetchImpl });
    const scenes = realDuration <= MAX_DURATION_FOR_DEEP ? await sceneTimes(download.filePath, ffmpeg) : [];
    const frames = await extractFrames2({ file: download.filePath, duration: realDuration, scenes, dir: outDir, ffmpeg });
    let visual = { available: false, reason: "no-frames" };
    if (frames.count > 0) {
      try {
        visual = await visionAnalyze({ frames: frames.list, fetchImpl });
      } catch (error) {
        visual = { available: false, reason: String(error?.message ?? error).slice(0, 80) };
      }
    }
    const audio = hasAudio ? await audioAnalyze({ file: download.filePath, ffmpeg }) : { meanVolume: null, maxVolume: null, silenceSec: 0 };
    return {
      ok: true,
      code: 0,
      message: "OK",
      requestId,
      data: {
        mode: "deep",
        video,
        subtitle: subtitle.available ? subtitle : base.data.subtitle,
        comments: base.data.comments,
        danmaku: { ...danmaku, duration: realDuration },
        visual,
        audio,
        frames: { count: frames.count, times: frames.times, sheet: frames.sheet, frameDir: frames.frameDir },
        media: {
          width: videoStream?.width ?? null,
          height: videoStream?.height ?? null,
          duration: realDuration,
          hasAudio
        },
        download: { sizeBytes: download.sizeBytes, downloadMs: download.downloadMs, quality: download.quality }
      }
    };
  } finally {
    if (!keepVideo) {
      try {
        fs3.rmSync(download.filePath, { force: true });
      } catch {
      }
    }
  }
}

// packages/bili-tools/src/commands/read-utils.js
async function requestWithRequestId2(params, requestId) {
  try {
    return await requestJson(params);
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) {
      error.requestId = requestId;
    }
    throw error;
  }
}
function normalizeReplies(replies, options) {
  const events = [];
  let skipped = 0;
  for (const raw of replies) {
    try {
      events.push(normalizeComment(raw, options));
    } catch (error) {
      if (error?.code !== "BAD_COMMENT") throw error;
      skipped += 1;
    }
  }
  return { events, skipped };
}

// packages/bili-tools/src/commands/thread.js
var THREAD_TYPES = /* @__PURE__ */ new Set([1, 11, 17]);
async function readThread({ oid, root, type = 1, bvid, pn = 1, ps = 20, cookie, fetchImpl = fetch }) {
  const normalizedOid = requirePositiveId(oid, "oid");
  const normalizedRoot = requirePositiveId(root, "root");
  assertAllowedValue(type, "type", THREAD_TYPES);
  assertBvid(bvid);
  assertPagination({ ps, pn });
  const requestId = newRequestId();
  const traceId = newTraceId();
  const payload = await requestWithRequestId2({
    url: "https://api.bilibili.com/x/v2/reply/reply",
    params: { type, oid: normalizedOid, root: normalizedRoot, pn, ps },
    cookie,
    fetchImpl
  }, requestId);
  if (payload?.code !== 0) {
    const error = new BiliError("THREAD_FAILED", `\u697C\u4E2D\u697C\u8BFB\u53D6\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const replies = Array.isArray(payload.data?.replies) ? payload.data.replies : [];
  const { events, skipped } = normalizeReplies(replies, {
    oid: normalizedOid,
    bvid,
    type,
    traceId,
    kind: type === 1 ? "video" : "dynamic"
  });
  return { ok: true, code: 0, message: "OK", requestId, data: { events, skipped } };
}

// packages/bili-tools/src/commands/dynamic-comments.js
var DYNAMIC_TYPES = /* @__PURE__ */ new Set([11, 17]);
var SORTS2 = /* @__PURE__ */ new Set(["hot", "time"]);
async function readDynamicComments({ dynamicId, type = 11, sort = "hot", ps = 20, pn = 1, cookie, fetchImpl = fetch }) {
  const normalizedDynamicId = requirePositiveId(dynamicId, "dynamicId");
  assertAllowedValue(type, "type", DYNAMIC_TYPES);
  assertAllowedValue(sort, "sort", SORTS2);
  assertPagination({ ps, pn });
  const requestId = newRequestId();
  const traceId = newTraceId();
  const payload = await requestWithRequestId2({
    url: "https://api.bilibili.com/x/v2/reply",
    params: { type, oid: normalizedDynamicId, sort: sort === "time" ? 0 : 2, ps, pn },
    cookie,
    fetchImpl
  }, requestId);
  if (payload?.code !== 0) {
    const error = new BiliError("DYNAMIC_COMMENTS_FAILED", `\u52A8\u6001\u8BC4\u8BBA\u8BFB\u53D6\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const replies = Array.isArray(payload.data?.replies) ? payload.data.replies : [];
  const { events, skipped } = normalizeReplies(replies, {
    oid: normalizedDynamicId,
    type,
    traceId,
    kind: "dynamic"
  });
  return { ok: true, code: 0, message: "OK", requestId, data: { events, skipped } };
}

// packages/bili-tools/src/commands/dm.js
var SESSION_TYPES = /* @__PURE__ */ new Set([1, 2]);
var MAX_TIMESTAMP = 253402271999;
var NUMERIC_STRING2 = /^\d+$/;
var ZEROES = /^0+$/;
var badDm = (field, message) => new BiliError("BAD_DM_MESSAGE", message, { details: { field } });
function normalizeTimestamp(value) {
  const text = typeof value === "string" ? value.trim() : null;
  const seconds = typeof value === "number" ? value : text && NUMERIC_STRING2.test(text) ? Number(text) : NaN;
  if (!Number.isSafeInteger(seconds) || seconds < 1 || seconds > MAX_TIMESTAMP) {
    throw badDm("timestamp", `\u79C1\u4FE1 timestamp \u7F3A\u5931\u6216\u975E\u6CD5\uFF1A${String(value)}`);
  }
  return seconds;
}
function requireUid(value, field, { allowZero }) {
  if (typeof value === "number") {
    const valid = Number.isSafeInteger(value) && (allowZero ? value >= 0 : value > 0);
    if (valid) return String(value);
    throw badDm(field, `\u79C1\u4FE1 ${field} \u7F3A\u5931\u6216\u975E\u6CD5\uFF1A${String(value)}`);
  }
  if (typeof value === "string") {
    const trimmed2 = value.trim();
    if (NUMERIC_STRING2.test(trimmed2) && (allowZero || !ZEROES.test(trimmed2))) {
      return trimmed2;
    }
  }
  throw badDm(field, `\u79C1\u4FE1 ${field} \u7F3A\u5931\u6216\u975E\u6CD5\uFF1A${String(value)}`);
}
function normalizeSeqno(value) {
  if (typeof value === "string") {
    const trimmed2 = value.trim();
    return trimmed2 === "" ? null : trimmed2;
  }
  if (typeof value === "number" && Number.isSafeInteger(value)) {
    return String(value);
  }
  return null;
}
function resolveMessageKey(raw, talkerId) {
  const rawKey = raw.msg_key;
  let msgKey = null;
  if (typeof rawKey === "string") {
    const trimmed2 = rawKey.trim();
    if (trimmed2 !== "") msgKey = trimmed2;
  } else if (typeof rawKey === "number" && Number.isSafeInteger(rawKey)) {
    msgKey = String(rawKey);
  }
  if (msgKey !== null) {
    return { msgKey, dedupeKey: `bilibili:dm:${msgKey}` };
  }
  const seqno = normalizeSeqno(raw.msg_seqno);
  const scopedTalker = talkerId === void 0 || talkerId === null ? "" : String(talkerId).trim();
  if (!seqno || !scopedTalker) {
    throw badDm("msg_key", "\u79C1\u4FE1 msg_key \u7F3A\u5931\u3001\u65E0\u6CD5\u5B89\u5168\u8868\u793A\u4E14\u65E0\u53EF\u7528 msg_seqno/talkerId");
  }
  return {
    msgKey: seqno,
    dedupeKey: `bilibili:dm:${scopedTalker}:seq:${seqno}`
  };
}
function parseContent(content, msgType) {
  if (msgType !== 1 || typeof content !== "string") return "";
  try {
    const parsed = JSON.parse(content);
    if (parsed === null || Array.isArray(parsed)) return "";
    if (typeof parsed === "object") {
      return typeof parsed.content === "string" ? parsed.content.trim() : "";
    }
  } catch {
    return content.trim();
  }
  return content.trim();
}
function normalizeDmMessage(raw, { traceId, talkerId } = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw badDm("message", "\u79C1\u4FE1\u6570\u636E\u7F3A\u5931\u6216\u975E\u6CD5");
  }
  const { msgKey, dedupeKey } = resolveMessageKey(raw, talkerId);
  const senderUid = requireUid(raw.sender_uid, "sender_uid", { allowZero: true });
  const receiverId = requireUid(raw.receiver_id, "receiver_id", { allowZero: false });
  const timestamp = normalizeTimestamp(raw.timestamp);
  const msgType = raw.msg_type ?? 1;
  if (!Number.isSafeInteger(msgType) || msgType <= 0) {
    throw badDm("msg_type", `\u79C1\u4FE1 msg_type \u975E\u6CD5\uFF1A${String(msgType)}`);
  }
  if (typeof traceId !== "string" || traceId.trim() === "") {
    throw badDm("traceId", "\u79C1\u4FE1 traceId \u7F3A\u5931\u6216\u975E\u6CD5");
  }
  const nowSec = Math.floor(Date.now() / 1e3);
  const event = {
    schemaVersion: 1,
    eventId: newId("evt"),
    type: "dm.received",
    source: "bilibili",
    occurredAt: toIso(timestamp),
    receivedAt: toIso(Math.max(nowSec, timestamp)),
    actor: { uid: senderUid, nameHash: hashUid(senderUid) },
    target: { kind: "dm", oid: receiverId, type: msgType },
    payload: { msgKey, text: parseContent(raw.content, msgType), msgType },
    dedupeKey,
    traceId,
    rawRef: null
  };
  const parsed = EventEnvelopeSchema.safeParse(event);
  if (!parsed.success) {
    throw new BiliError("BAD_DM_MESSAGE", "\u79C1\u4FE1\u4E8B\u4EF6\u4E0D\u5408\u6CD5", {
      details: { field: "event", issues: parsed.error.issues }
    });
  }
  return event;
}
async function listSessions({ cookie, size = 20, fetchImpl = fetch } = {}) {
  if (!Number.isInteger(size) || size < 1 || size > 100) {
    throw new BiliError("BAD_ARGUMENTS", `size \u5FC5\u987B\u662F 1-100 \u7684\u6574\u6570\uFF1A${String(size)}`, {
      details: { field: "size" }
    });
  }
  const requestId = newRequestId();
  const payload = await requestWithRequestId2({
    url: "https://api.vc.bilibili.com/session_svr/v1/session_svr/get_sessions",
    params: { session_type: 4, size, mobi_app: "web" },
    cookie,
    referer: "https://message.bilibili.com/",
    fetchImpl
  }, requestId);
  if (payload?.code !== 0) {
    const error = new BiliError("SESSIONS_FAILED", `\u79C1\u4FE1\u4F1A\u8BDD\u8BFB\u53D6\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const sessions = Array.isArray(payload.data?.session_list) ? payload.data.session_list : [];
  return { ok: true, code: 0, message: "OK", requestId, data: { sessions } };
}
async function readMessages({ talkerId, sessionType = 1, size = 20, cookie, fetchImpl = fetch } = {}) {
  const normalizedTalkerId = requirePositiveId(talkerId, "talkerId");
  assertAllowedValue(sessionType, "sessionType", SESSION_TYPES);
  if (!Number.isInteger(size) || size < 1 || size > 2e3) {
    throw new BiliError("BAD_ARGUMENTS", `size \u5FC5\u987B\u662F 1-2000 \u7684\u6574\u6570\uFF1A${String(size)}`, {
      details: { field: "size" }
    });
  }
  const requestId = newRequestId();
  const traceId = newTraceId();
  const payload = await requestWithRequestId2({
    url: "https://api.vc.bilibili.com/svr_sync/v1/svr_sync/fetch_session_msgs",
    params: { talker_id: normalizedTalkerId, session_type: sessionType, size, mobi_app: "web" },
    cookie,
    referer: "https://message.bilibili.com/",
    fetchImpl
  }, requestId);
  if (payload?.code !== 0) {
    const error = new BiliError("MESSAGES_FAILED", `\u79C1\u4FE1\u6D88\u606F\u8BFB\u53D6\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const messages = Array.isArray(payload.data?.messages) ? payload.data.messages : [];
  const events = [];
  let skipped = 0;
  for (const raw of messages) {
    try {
      events.push(normalizeDmMessage(raw, { traceId, talkerId: normalizedTalkerId }));
    } catch (error) {
      if (error?.code !== "BAD_DM_MESSAGE") throw error;
      skipped += 1;
    }
  }
  return { ok: true, code: 0, message: "OK", requestId, data: { events, skipped } };
}

// packages/bili-tools/src/commands/dm-send.js
import crypto3 from "node:crypto";
import fs4 from "node:fs";
import os3 from "node:os";
import path4 from "node:path";

// packages/bili-tools/src/commands/write-utils.js
function assertOptionalBoolean(value, field) {
  if (value !== void 0 && typeof value !== "boolean") {
    throw new BiliError("BAD_ARGUMENTS", `${field} \u5FC5\u987B\u662F\u5E03\u5C14\u503C`, { details: { field } });
  }
  return value;
}
function assertWriteMode(dry, go) {
  const valid = (value) => value === void 0 || typeof value === "boolean";
  if (!valid(dry) || !valid(go)) {
    throw new BiliError("BAD_ARGUMENTS", "dry \u4E0E go \u5FC5\u987B\u662F\u5E03\u5C14\u503C");
  }
  if (dry === true === (go === true)) {
    throw new BiliError("BAD_ARGUMENTS", "dry \u4E0E go \u5FC5\u987B\u4E14\u53EA\u80FD\u6307\u5B9A\u4E00\u4E2A", { details: { field: "dry" } });
  }
}
function requireCsrf(cookie) {
  if (typeof cookie === "string") {
    for (const part of cookie.split(";")) {
      const separator = part.indexOf("=");
      if (separator <= 0) continue;
      if (part.slice(0, separator).trim() === "bili_jct") {
        const value = part.slice(separator + 1).trim();
        if (value) return value;
      }
    }
  }
  throw new BiliError("BAD_CREDENTIALS", "\u51ED\u636E\u7F3A\u5C11 bili_jct", { details: { field: "bili_jct" } });
}
async function requestWrite(promise, requestId) {
  try {
    return await promise;
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) {
      error.requestId = requestId;
    }
    if (error?.code === "NETWORK" || error?.code === "HTTP_ERROR" && error.retryable === true) {
      const wrapped = new BiliError("UNCONFIRMED", "\u5199\u8BF7\u6C42\u7ED3\u679C\u672A\u77E5\uFF0C\u8BF7\u56DE\u8BFB\u6838\u67E5", { cause: error });
      wrapped.requestId = requestId;
      throw wrapped;
    }
    throw error;
  }
}

// packages/bili-tools/src/commands/dm-send.js
var SEND_URL = "https://api.vc.bilibili.com/web_im/v1/web_im/send_msg";
var MAX_MESSAGE_LENGTH = 300;
function cookieValue(cookie, name) {
  if (typeof cookie !== "string") return "";
  for (const part of cookie.split(";")) {
    const separator = part.indexOf("=");
    if (separator > 0 && part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }
  return "";
}
function stableDevId() {
  const dir = process.env.BILI_CRED_PATH ? path4.dirname(process.env.BILI_CRED_PATH) : path4.join(os3.homedir(), ".bili-ai");
  const file = path4.join(dir, "dev_id");
  try {
    const value2 = fs4.readFileSync(file, "utf8").trim();
    if (/^WEB-[0-9A-F-]{20,}$/i.test(value2)) return value2;
  } catch {
  }
  const value = `WEB-${crypto3.randomUUID().toUpperCase()}`;
  try {
    fs4.mkdirSync(dir, { recursive: true });
    fs4.writeFileSync(file, `${value}
`, { mode: 384 });
  } catch (error) {
    throw new BiliError("BAD_CREDENTIALS", "\u65E0\u6CD5\u4FDD\u5B58\u79C1\u4FE1\u8BBE\u5907 ID", { cause: error });
  }
  return value;
}
async function sendDm({ toUid, message, dry, go, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId();
  let csrf;
  let receiver;
  let sender;
  try {
    assertWriteMode(dry, go);
    receiver = requirePositiveId(toUid, "toUid");
    sender = requirePositiveId(cookieValue(cookie, "DedeUserID"), "senderUid");
    if (typeof message !== "string" || message.trim() === "") {
      throw new BiliError("BAD_ARGUMENTS", "message \u4E0D\u80FD\u4E3A\u7A7A", { details: { field: "message" } });
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      throw new BiliError("BAD_ARGUMENTS", `message \u4E0D\u80FD\u8D85\u8FC7 ${MAX_MESSAGE_LENGTH} \u4E2A\u5B57\u7B26`, { details: { field: "message" } });
    }
    csrf = requireCsrf(cookie);
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) error.requestId = requestId;
    throw error;
  }
  const body = {
    "msg[sender_uid]": sender,
    "msg[receiver_id]": receiver,
    "msg[receiver_type]": "1",
    "msg[msg_type]": "1",
    "msg[msg_status]": "0",
    "msg[timestamp]": String(Math.floor(Date.now() / 1e3)),
    "msg[dev_id]": stableDevId(),
    "msg[content]": JSON.stringify({ content: message }),
    csrf
  };
  if (dry) {
    return {
      ok: true,
      code: 0,
      message: "dry-run",
      requestId,
      data: { dry: true, toUid: receiver, body: { ...body, csrf: "***" } }
    };
  }
  const payload = await requestWrite(requestJson({
    url: SEND_URL,
    method: "POST",
    form: body,
    cookie,
    referer: "https://message.bilibili.com/",
    fetchImpl
  }), requestId);
  if (payload?.code !== 0) {
    const error = new BiliError("DM_FAILED", `\u79C1\u4FE1\u53D1\u9001\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const msgKey = payload?.data?.msg_key_str ?? payload?.data?.msg_key ?? null;
  return {
    ok: true,
    code: 0,
    message: "OK",
    requestId,
    data: { msgKey: msgKey === null ? null : String(msgKey) }
  };
}

// packages/bili-tools/src/commands/comment.js
var COMMENT_TYPES = /* @__PURE__ */ new Set([1, 11, 17]);
var MAX_MESSAGE_LENGTH2 = 1e3;
var HOME_REFERER = "https://www.bilibili.com/";
function normalizeCommentInput({ oid, bvid, message, root, parent, type, atNameToMid }) {
  const normalizedOid = requirePositiveId(oid, "oid");
  assertAllowedValue(type, "type", COMMENT_TYPES);
  assertBvid(bvid);
  if (typeof message !== "string" || message.trim() === "") {
    throw new BiliError("BAD_ARGUMENTS", "message \u4E0D\u80FD\u4E3A\u7A7A", { details: { field: "message" } });
  }
  if (message.length > MAX_MESSAGE_LENGTH2) {
    throw new BiliError("BAD_ARGUMENTS", `message \u4E0D\u80FD\u8D85\u8FC7 ${MAX_MESSAGE_LENGTH2} \u4E2A\u5B57\u7B26`, {
      details: { field: "message" }
    });
  }
  const normalized = { oid: normalizedOid, message };
  if (root !== void 0 && root !== null) normalized.root = requirePositiveId(root, "root");
  if (parent !== void 0 && parent !== null) normalized.parent = requirePositiveId(parent, "parent");
  if (atNameToMid && typeof atNameToMid === "object") {
    const map = {};
    for (const [name, mid] of Object.entries(atNameToMid)) {
      const n = String(name ?? "").trim();
      if (n === "") continue;
      map[n] = Number(requirePositiveId(mid, "atNameToMid"));
    }
    if (Object.keys(map).length > 0) normalized.atNameToMid = map;
  }
  return normalized;
}
function receiptId(data, primaryKey, fallbackKey) {
  const raw = [data?.[primaryKey], data?.[fallbackKey]].find(
    (value) => value !== void 0 && value !== null && String(value).trim() !== ""
  );
  if (raw === void 0) return null;
  try {
    return requirePositiveId(raw, primaryKey);
  } catch {
    return null;
  }
}
async function postComment({
  oid,
  bvid,
  message,
  root,
  parent,
  type = 1,
  atNameToMid,
  dry,
  go,
  cookie,
  fetchImpl = fetch
} = {}) {
  const requestId = newRequestId();
  let normalized;
  let csrf;
  try {
    assertWriteMode(dry, go);
    normalized = normalizeCommentInput({ oid, bvid, message, root, parent, type, atNameToMid });
    csrf = requireCsrf(cookie);
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) error.requestId = requestId;
    throw error;
  }
  const body = {
    type: String(type),
    oid: normalized.oid,
    message: normalized.message,
    plat: "1",
    csrf
  };
  if (normalized.root !== void 0) body.root = normalized.root;
  if (normalized.parent !== void 0) body.parent = normalized.parent;
  if (normalized.atNameToMid) body.at_name_to_mid = JSON.stringify(normalized.atNameToMid);
  if (dry) {
    return {
      ok: true,
      code: 0,
      message: "dry-run",
      requestId,
      data: { dry: true, body: { ...body, csrf: "***" } }
    };
  }
  const nav = await requestWithRequestId2({
    url: "https://api.bilibili.com/x/web-interface/nav",
    cookie,
    fetchImpl
  }, requestId);
  if (nav?.code !== 0 || !nav.data?.isLogin) {
    const error = new BiliError("NOT_LOGGED_IN", `\u672A\u767B\u5F55\uFF1Acode=${nav?.code ?? "null"} ${nav?.message ?? ""}`);
    error.requestId = requestId;
    throw error;
  }
  const payload = await requestWrite(requestJson({
    url: "https://api.bilibili.com/x/v2/reply/add",
    method: "POST",
    form: body,
    cookie,
    referer: bvid ? `https://www.bilibili.com/video/${bvid}/` : HOME_REFERER,
    fetchImpl
  }), requestId);
  if (payload?.code !== 0) {
    const error = new BiliError("COMMENT_FAILED", `\u8BC4\u8BBA\u53D1\u9001\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const rpid = receiptId(payload?.data, "rpid_str", "rpid");
  if (rpid === null) {
    const error = new BiliError("UNCONFIRMED", "\u8BC4\u8BBA\u53D1\u9001\u8FD4\u56DE\u6210\u529F\u4F46\u56DE\u6267 rpid \u7F3A\u5931\u6216\u975E\u6CD5");
    error.requestId = requestId;
    throw error;
  }
  return { ok: true, code: 0, message: "OK", requestId, data: { rpid } };
}

// packages/bili-tools/src/commands/dynamic.js
var MAX_TEXT_LENGTH = 300;
var CREATE_URL = "https://api.bilibili.com/x/dynamic/feed/create/dyn";
var NAV_URL = "https://api.bilibili.com/x/web-interface/nav";
var REFERER = "https://t.bilibili.com/";
function receiptId2(data, primaryKey, fallbackKey) {
  const raw = [data?.[primaryKey], data?.[fallbackKey]].find(
    (value) => value !== void 0 && value !== null && String(value).trim() !== ""
  );
  if (raw === void 0) return null;
  try {
    return requirePositiveId(raw, primaryKey);
  } catch {
    return null;
  }
}
async function signedQuery({ cookie, csrf, fetchImpl }) {
  try {
    const nav = await requestJson({ url: NAV_URL, cookie, fetchImpl });
    const images = nav?.data?.wbi_img;
    if (images?.img_url && images?.sub_url) {
      const signed = signWbi({ csrf }, images);
      return signed.query;
    }
  } catch {
  }
  return `csrf=${encodeURIComponent(csrf)}`;
}
async function postDynamic({ text, atMid, atName, dry, go, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId();
  let csrf;
  let payloadBody;
  try {
    assertWriteMode(dry, go);
    if (typeof text !== "string") {
      throw new BiliError("BAD_ARGUMENTS", "text \u5FC5\u987B\u662F\u5B57\u7B26\u4E32", { details: { field: "text" } });
    }
    const trimmed2 = text.trim();
    const hasAt = atMid !== void 0 && atMid !== null && String(atMid).trim() !== "";
    if (trimmed2 === "" && !hasAt) {
      throw new BiliError("BAD_ARGUMENTS", "text \u4E0D\u80FD\u4E3A\u7A7A", { details: { field: "text" } });
    }
    if (text.length > MAX_TEXT_LENGTH) {
      throw new BiliError("BAD_ARGUMENTS", `text \u4E0D\u80FD\u8D85\u8FC7 ${MAX_TEXT_LENGTH} \u4E2A\u5B57\u7B26`, {
        details: { field: "text" }
      });
    }
    let at = null;
    if (hasAt) {
      const mid = requirePositiveId(atMid, "atMid");
      const name = String(atName ?? "").trim();
      if (name === "") {
        throw new BiliError("BAD_ARGUMENTS", "atName \u4E0D\u80FD\u4E3A\u7A7A", { details: { field: "atName" } });
      }
      at = { mid, name };
    }
    csrf = requireCsrf(cookie);
    const contents = [];
    if (trimmed2 !== "") {
      contents.push({ raw_text: at && !/\s$/.test(text) ? `${text}
` : text, type: 1, biz_id: "" });
    }
    if (at) contents.push({ raw_text: `@${at.name} `, type: 2, biz_id: at.mid });
    payloadBody = {
      dyn_req: {
        content: { contents },
        scene: 1,
        meta: { app_meta: { from: "create.dynamic.web", mobi_app: "web" } }
      }
    };
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) error.requestId = requestId;
    throw error;
  }
  if (dry) {
    return {
      ok: true,
      code: 0,
      message: "dry-run",
      requestId,
      data: { dry: true, body: payloadBody }
    };
  }
  const query = await signedQuery({ cookie, csrf, fetchImpl });
  const payload = await requestWrite(requestJson({
    url: `${CREATE_URL}?${query}`,
    method: "POST",
    json: payloadBody,
    cookie,
    referer: REFERER,
    fetchImpl
  }), requestId);
  if (payload?.code !== 0) {
    const error = new BiliError("DYNAMIC_FAILED", `\u52A8\u6001\u53D1\u9001\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const dynamicId = receiptId2(payload?.data, "dyn_id_str", "dyn_id");
  if (dynamicId === null) {
    const error = new BiliError("UNCONFIRMED", "\u52A8\u6001\u53D1\u9001\u8FD4\u56DE\u6210\u529F\u4F46\u56DE\u6267 dynamic_id \u7F3A\u5931\u6216\u975E\u6CD5");
    error.requestId = requestId;
    throw error;
  }
  return { ok: true, code: 0, message: "OK", requestId, data: { dynamicId } };
}
var DELETE_URL = "https://api.vc.bilibili.com/dynamic_svr/v1/dynamic_svr/rm_dynamic";
async function removeDynamic({ dynamicId, dry, go, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId();
  let csrf;
  let id;
  try {
    assertWriteMode(dry, go);
    id = requirePositiveId(dynamicId, "id");
    csrf = requireCsrf(cookie);
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) error.requestId = requestId;
    throw error;
  }
  if (dry) {
    return {
      ok: true,
      code: 0,
      message: "dry-run",
      requestId,
      data: { dry: true, action: "rm", dynamicId: id }
    };
  }
  const form = new FormData();
  form.append("dynamic_id", id);
  form.append("csrf", csrf);
  form.append("csrf_token", csrf);
  const payload = await requestWrite((async () => {
    let response;
    try {
      response = await fetchImpl(DELETE_URL, {
        method: "POST",
        headers: { "user-agent": UA, referer: REFERER, cookie },
        body: form,
        signal: AbortSignal.timeout(2e4)
      });
    } catch (error) {
      throw new BiliError("NETWORK", "\u8BF7\u6C42\u5931\u8D25\uFF08\u7F51\u7EDC\u5F02\u5E38\u6216\u8D85\u65F6\uFF09", { retryable: true, cause: error });
    }
    if (response.status === 412 || response.status === 429) {
      throw new BiliError("RISK_CONTROL", `HTTP ${response.status}`, { retryable: true });
    }
    let text;
    try {
      text = await response.text();
    } catch (error) {
      throw new BiliError("NETWORK", "\u8BFB\u53D6\u54CD\u5E94\u5931\u8D25", { retryable: true, cause: error });
    }
    if (!response.ok) {
      throw new BiliError("HTTP_ERROR", `HTTP ${response.status}`, { retryable: response.status >= 500 });
    }
    try {
      return JSON.parse(text);
    } catch (error) {
      throw new BiliError("NON_JSON", `HTTP ${response.status} \u975E JSON`, { retryable: false, cause: error });
    }
  })(), requestId);
  if (payload?.code === 500404) {
    return { ok: true, code: 0, message: "already-deleted", requestId, data: { dynamicId: id, alreadyDeleted: true } };
  }
  if (payload?.code !== 0) {
    const error = new BiliError("DYNAMIC_DELETE_FAILED", `\u5220\u9664\u52A8\u6001\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  return { ok: true, code: 0, message: "OK", requestId, data: { dynamicId: id } };
}

// packages/bili-tools/src/commands/like.js
var CHECK_URL = "https://api.bilibili.com/x/web-interface/archive/has/like";
var LIKE_URL = "https://api.bilibili.com/x/web-interface/archive/like";
async function decideLike({ bvid, check, dry, go, like = true, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId();
  let csrf;
  try {
    assertBvid(bvid);
    if (bvid === void 0 || bvid === null) {
      throw new BiliError("BAD_ARGUMENTS", "bvid \u4E0D\u80FD\u4E3A\u7A7A", { details: { field: "bvid" } });
    }
    assertOptionalBoolean(check, "check");
    assertOptionalBoolean(like, "like");
    if (check === true && (dry !== void 0 || go !== void 0)) {
      throw new BiliError("BAD_ARGUMENTS", "check \u4E0E dry/go \u4E0D\u80FD\u540C\u65F6\u6307\u5B9A", {
        details: { field: "check" }
      });
    }
    if (!check) {
      assertWriteMode(dry, go);
      csrf = requireCsrf(cookie);
    }
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) error.requestId = requestId;
    throw error;
  }
  if (check) {
    const payload2 = await requestWithRequestId2({
      url: CHECK_URL,
      params: { bvid },
      cookie,
      fetchImpl
    }, requestId);
    if (payload2?.code !== 0) {
      const error = new BiliError("LIKE_CHECK_FAILED", `\u70B9\u8D5E\u72B6\u6001\u8BFB\u53D6\u5931\u8D25\uFF1A${payload2?.code ?? "null"} ${payload2?.message ?? ""}`, {
        details: { code: payload2?.code ?? null, message: payload2?.message ?? null }
      });
      error.requestId = requestId;
      throw error;
    }
    return {
      ok: true,
      code: 0,
      message: "OK",
      requestId,
      data: { liked: Number(payload2?.data) === 1 }
    };
  }
  const form = { bvid, like: like ? 1 : 2, csrf };
  if (dry) {
    return {
      ok: true,
      code: 0,
      message: "dry-run",
      requestId,
      data: { dry: true, form: { ...form, csrf: "***" } }
    };
  }
  const payload = await requestWrite(requestJson({
    url: LIKE_URL,
    method: "POST",
    form,
    cookie,
    fetchImpl
  }), requestId);
  if (payload?.code !== 0) {
    const error = new BiliError("LIKE_FAILED", `\u70B9\u8D5E\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  return { ok: true, code: 0, message: "OK", requestId, data: { liked: like } };
}

// packages/bili-tools/src/commands/fav.js
var DEAL_URL = "https://api.bilibili.com/x/v3/fav/resource/deal";
async function dealFavorite({ aid, mediaId, add = true, dry, go, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId();
  let normalizedAid;
  let normalizedMediaId;
  let csrf;
  try {
    assertWriteMode(dry, go);
    assertOptionalBoolean(add, "add");
    normalizedAid = requirePositiveId(aid, "aid");
    normalizedMediaId = requirePositiveId(mediaId, "mediaId");
    csrf = requireCsrf(cookie);
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) error.requestId = requestId;
    throw error;
  }
  const form = { rid: normalizedAid, type: 2, csrf, platform: "web" };
  if (add) form.add_media_ids = normalizedMediaId;
  else form.del_media_ids = normalizedMediaId;
  if (dry) {
    return {
      ok: true,
      code: 0,
      message: "dry-run",
      requestId,
      data: { dry: true, form: { ...form, csrf: "***" } }
    };
  }
  const payload = await requestWrite(requestJson({
    url: DEAL_URL,
    method: "POST",
    form,
    cookie,
    fetchImpl
  }), requestId);
  if (payload?.code !== 0) {
    const error = new BiliError("FAVORITE_FAILED", `\u6536\u85CF\u64CD\u4F5C\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  return { ok: true, code: 0, message: "OK", requestId, data: { added: add } };
}

// packages/bili-tools/src/commands/follow.js
var MODIFY_URL = "https://api.bilibili.com/x/relation/modify";
async function modifyFollow({ fid, follow = true, dry, go, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId();
  let normalizedFid;
  let csrf;
  try {
    assertWriteMode(dry, go);
    assertOptionalBoolean(follow, "follow");
    normalizedFid = requirePositiveId(fid, "fid");
    csrf = requireCsrf(cookie);
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) error.requestId = requestId;
    throw error;
  }
  const form = { fid: normalizedFid, act: follow ? 1 : 2, re_src: 11, csrf };
  if (dry) {
    return {
      ok: true,
      code: 0,
      message: "dry-run",
      requestId,
      data: { dry: true, form: { ...form, csrf: "***" } }
    };
  }
  const payload = await requestWrite(requestJson({
    url: MODIFY_URL,
    method: "POST",
    form,
    cookie,
    fetchImpl
  }), requestId);
  if (payload?.code !== 0) {
    const error = new BiliError("FOLLOW_FAILED", `\u5173\u6CE8\u64CD\u4F5C\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  return { ok: true, code: 0, message: "OK", requestId, data: { following: follow } };
}

// packages/bili-tools/src/commands/web-search.js
var SEARCH_URL = "https://www.bing.com/search";
var MAX_LIMIT = 10;
var MAX_QUERY = 200;
function decodeBingUrl(href) {
  const raw = String(href ?? "").replace(/&amp;/g, "&");
  try {
    const url = new URL(raw, "https://www.bing.com");
    if (/(^|\.)bing\.com$/i.test(url.hostname) && url.pathname.startsWith("/ck/a")) {
      const u = url.searchParams.get("u") ?? "";
      if (u.startsWith("a1")) {
        const b64 = u.slice(2).replace(/-/g, "+").replace(/_/g, "/");
        const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - b64.length % 4);
        const decoded = Buffer.from(b64 + pad, "base64").toString("utf8");
        if (/^https?:\/\//i.test(decoded)) return decoded;
      }
    }
    if (/^https?:\/\//i.test(raw)) return raw;
  } catch {
  }
  return null;
}
function stripTags(html) {
  return String(html ?? "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}
function parseBingResults(html, { limit = 5 } = {}) {
  const results = [];
  const seen = /* @__PURE__ */ new Set();
  const blocks = String(html ?? "").split(/<li[^>]*class="[^"]*b_algo[^"]*"[^>]*>/i).slice(1);
  for (const block of blocks) {
    if (results.length >= limit) break;
    const head = block.match(/<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!head) continue;
    const url = decodeBingUrl(head[1]);
    if (!url || seen.has(url)) continue;
    const title = stripTags(head[2]);
    if (title === "") continue;
    const p = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const snippet = stripTags(p ? p[1] : "").slice(0, 160);
    seen.add(url);
    results.push({ title: title.slice(0, 120), url, snippet });
  }
  return results;
}
async function webSearch({ query, limit = 5, fetchImpl = fetch } = {}) {
  const requestId = newRequestId();
  const q = String(query ?? "").trim();
  if (q === "") {
    throw new BiliError("BAD_ARGUMENTS", "query \u4E0D\u80FD\u4E3A\u7A7A", { details: { field: "query" } });
  }
  if (q.length > MAX_QUERY) {
    throw new BiliError("BAD_ARGUMENTS", `query \u4E0D\u80FD\u8D85\u8FC7 ${MAX_QUERY} \u5B57`, { details: { field: "query" } });
  }
  const n = Math.min(MAX_LIMIT, Math.max(1, Number(limit) || 5));
  const url = `${SEARCH_URL}?q=${encodeURIComponent(q)}&setlang=zh-Hans&count=${n}`;
  let response;
  try {
    response = await fetchImpl(url, {
      headers: {
        "user-agent": UA,
        accept: "text/html,application/xhtml+xml",
        "accept-language": "zh-CN,zh;q=0.9,en;q=0.6"
      },
      signal: AbortSignal.timeout(15e3)
    });
  } catch (error) {
    throw new BiliError("NETWORK", "\u641C\u7D22\u8BF7\u6C42\u5931\u8D25\uFF08\u7F51\u7EDC\u5F02\u5E38\u6216\u8D85\u65F6\uFF09", { retryable: true, cause: error });
  }
  if (response.status === 412 || response.status === 429) {
    throw new BiliError("RISK_CONTROL", `HTTP ${response.status}`, { retryable: true });
  }
  if (!response.ok) {
    throw new BiliError("HTTP_ERROR", `HTTP ${response.status}`, { retryable: response.status >= 500 });
  }
  const html = await response.text().catch(() => "");
  const results = parseBingResults(html, { limit: n });
  if (results.length === 0) {
    const error = new BiliError("SEARCH_FAILED", "\u6CA1\u6709\u89E3\u6790\u5230\u641C\u7D22\u7ED3\u679C\uFF08\u53EF\u80FD\u88AB\u53CD\u722C\u62E6\u622A\u6216\u9875\u9762\u6539\u7248\uFF09");
    error.requestId = requestId;
    throw error;
  }
  return { ok: true, code: 0, message: "OK", requestId, data: { query: q, results } };
}

// packages/bili-tools/src/commands/web-read.js
var READER_PREFIX = "https://r.jina.ai/";
var MAX_CHARS = 6e3;
async function webRead({ url, maxChars = 2e3, fetchImpl = fetch } = {}) {
  const requestId = newRequestId();
  let target;
  try {
    target = new URL(String(url ?? "").trim());
  } catch {
    throw new BiliError("BAD_ARGUMENTS", "url \u4E0D\u5408\u6CD5", { details: { field: "url" } });
  }
  if (!/^https?:$/.test(target.protocol)) {
    throw new BiliError("BAD_ARGUMENTS", "url \u5FC5\u987B\u662F http/https \u94FE\u63A5", { details: { field: "url" } });
  }
  const limit = Math.min(MAX_CHARS, Math.max(200, Number(maxChars) || 2e3));
  let response;
  try {
    response = await fetchImpl(`${READER_PREFIX}${target.href}`, {
      headers: { "user-agent": UA, accept: "text/plain" },
      signal: AbortSignal.timeout(2e4)
    });
  } catch (error) {
    throw new BiliError("NETWORK", "\u8BFB\u53D6\u7F51\u9875\u5931\u8D25\uFF08\u7F51\u7EDC\u5F02\u5E38\u6216\u8D85\u65F6\uFF09", { retryable: true, cause: error });
  }
  if (response.status === 429) throw new BiliError("RISK_CONTROL", "HTTP 429", { retryable: true });
  if (!response.ok) throw new BiliError("HTTP_ERROR", `HTTP ${response.status}`, { retryable: response.status >= 500 });
  const raw = await response.text().catch(() => "");
  const titleMatch = raw.match(/^Title:\s*(.+)$/m);
  const marker = raw.indexOf("Markdown Content:");
  const body = (marker >= 0 ? raw.slice(marker + "Markdown Content:".length) : raw).trim();
  const text = body.slice(0, limit);
  if (text === "") {
    const error = new BiliError("EMPTY_CONTENT", "\u7F51\u9875\u6CA1\u6709\u53EF\u8BFB\u6B63\u6587");
    error.requestId = requestId;
    throw error;
  }
  return {
    ok: true,
    code: 0,
    message: "OK",
    requestId,
    data: { url: target.href, title: titleMatch ? titleMatch[1].trim().slice(0, 120) : "", text }
  };
}

// packages/bili-tools/src/commands/msgfeed.js
var KINDS2 = /* @__PURE__ */ new Set(["at", "reply"]);
var MAX_PS = 20;
var BVID_IN_URI = /BV[0-9A-Za-z]{10}/;
var badMsg = (field, message) => new BiliError("BAD_MSG", message, { details: { field } });
function requireNumeric2(value, field) {
  const isNumber = typeof value === "number" && Number.isFinite(value);
  const isNumericString = typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value));
  if (!isNumber && !isNumericString) {
    throw badMsg(field, `\u6D88\u606F ${field} \u7F3A\u5931\u6216\u975E\u6CD5`);
  }
  return String(value).trim();
}
function resolveReplyTarget(item, { sourceId, rootId, targetId }) {
  const native = typeof item?.native_uri === "string" ? item.native_uri : "";
  const nativeRoot = /comment_root_id=(\d+)/.exec(native)?.[1];
  const nativeSecondary = /comment_secondary_id=(\d+)/.exec(native)?.[1];
  const root = nativeRoot || (rootId !== "0" ? rootId : targetId !== "0" ? targetId : sourceId);
  const parent = nativeSecondary || sourceId;
  return { root, parent };
}
function normalizeMsgfeedItem(raw, { kind, traceId } = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw badMsg("item", "\u6D88\u606F\u6570\u636E\u7F3A\u5931\u6216\u975E\u6CD5");
  }
  const item = raw.item;
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    throw badMsg("item", "\u6D88\u606F item \u7F3A\u5931\u6216\u975E\u6CD5");
  }
  if (Number(item.business_id) !== 1) {
    throw badMsg("business_id", `\u53EA\u652F\u6301\u89C6\u9891\u8BC4\u8BBA\u6D88\u606F\uFF0C\u5F53\u524D business_id=${String(item.business_id)}`);
  }
  if (typeof traceId !== "string" || traceId.trim() === "") {
    throw badMsg("traceId", "\u6D88\u606F traceId \u7F3A\u5931\u6216\u975E\u6CD5");
  }
  const uid = requireNumeric2(raw.user?.mid, "user.mid");
  const subjectId = requireNumeric2(item.subject_id, "subject_id");
  const sourceId = requireNumeric2(item.source_id, "source_id");
  const rootId = requireNumeric2(item.root_id ?? 0, "root_id");
  const targetId = requireNumeric2(item.target_id ?? 0, "target_id");
  const bvidMatch = typeof item.uri === "string" ? item.uri.match(BVID_IN_URI) : null;
  const bvid = bvidMatch ? bvidMatch[0] : "";
  if (!bvid) throw badMsg("uri", "\u6D88\u606F\u91CC\u6CA1\u6709 BV \u53F7");
  const timeValue = kind === "at" ? raw.at_time : raw.reply_time;
  const ctime = Number(timeValue);
  if (!Number.isFinite(ctime) || ctime <= 0) {
    throw badMsg("time", "\u6D88\u606F\u65F6\u95F4\u7F3A\u5931\u6216\u975E\u6CD5");
  }
  const { root, parent } = resolveReplyTarget(item, { sourceId, rootId, targetId });
  const nowSec = Math.floor(Date.now() / 1e3);
  const event = {
    schemaVersion: 1,
    eventId: newId("evt"),
    type: "comment.received",
    source: "bilibili",
    occurredAt: toIso(ctime),
    receivedAt: toIso(Math.max(nowSec, ctime)),
    actor: { uid, nameHash: hashUid(uid) },
    target: { kind: "video", oid: subjectId, bvid, root, parent, type: 1 },
    payload: {
      rpid: sourceId,
      text: String(item.source_content ?? "").trim(),
      likes: 0,
      ctime,
      via: kind,
      direct: true
    },
    dedupeKey: `bilibili:comment:${subjectId}:${sourceId}`,
    traceId,
    rawRef: null
  };
  const parsed = EventEnvelopeSchema.safeParse(event);
  if (!parsed.success) {
    throw new BiliError("BAD_MSG", "\u6D88\u606F\u4E8B\u4EF6\u4E0D\u5408\u6CD5", {
      details: { field: "event", issues: parsed.error.issues }
    });
  }
  return event;
}
async function readMsgfeed({ kind, ps = 20, pn = 1, cookie, fetchImpl = fetch } = {}) {
  assertAllowedValue(kind, "kind", KINDS2);
  if (!Number.isInteger(ps) || ps < 1 || ps > MAX_PS) {
    throw new BiliError("BAD_ARGUMENTS", `ps \u5FC5\u987B\u662F 1-${MAX_PS} \u7684\u6574\u6570\uFF1A${String(ps)}`, { details: { field: "ps" } });
  }
  if (!Number.isInteger(pn) || pn < 1) {
    throw new BiliError("BAD_ARGUMENTS", `pn \u5FC5\u987B\u662F\u5927\u4E8E\u7B49\u4E8E 1 \u7684\u6574\u6570\uFF1A${String(pn)}`, { details: { field: "pn" } });
  }
  const requestId = newRequestId();
  const traceId = newTraceId();
  const payload = await requestWithRequestId2({
    url: `https://api.bilibili.com/x/msgfeed/${kind}`,
    params: { platform: "web", build: 0, mobi_app: "web", pn, ps },
    cookie,
    referer: "https://message.bilibili.com/",
    fetchImpl
  }, requestId);
  if (payload?.code !== 0) {
    const error = new BiliError("MSGFEED_FAILED", `\u6D88\u606F\u5217\u8868\u8BFB\u53D6\u5931\u8D25\uFF1A${payload?.code ?? "null"} ${payload?.message ?? ""}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    });
    error.requestId = requestId;
    throw error;
  }
  const items = Array.isArray(payload.data?.items) ? payload.data.items : [];
  const events = [];
  let skipped = 0;
  for (const raw of items) {
    try {
      events.push(normalizeMsgfeedItem(raw, { kind, traceId }));
    } catch (error) {
      if (error?.code !== "BAD_MSG") throw error;
      skipped += 1;
    }
  }
  return {
    ok: true,
    code: 0,
    message: "OK",
    requestId,
    data: { events, skipped, cursor: payload.data?.cursor ?? null }
  };
}

// packages/bili-tools/src/cli.js
var USAGE = [
  "\u7528\u6CD5: bili <command> [options]",
  "",
  "\u547D\u4EE4:",
  "  auth [status|login]             \u67E5\u770B\u767B\u5F55\u72B6\u6001\uFF0C\u6216\u626B\u7801\u767B\u5F55",
  "  comments <bvid>                 \u8BFB\u53D6\u89C6\u9891\u8BC4\u8BBA (--sort hot|time --ps 1-20 --pn)",
  "  popular                         \u8BFB\u53D6\u70ED\u95E8\u89C6\u9891 (--ps --pn)",
  "  watch <bvid>                    \u770B\u89C6\u9891\uFF1A\u5143\u6570\u636E + \u5B57\u5E55 + \u70ED\u8BC4 + \u53EF\u9009\u753B\u9762\u7406\u89E3",
  "  watch-deep <bvid>               \u6DF1\u5EA6\u770B\u89C6\u9891\uFF1AGopeed \u4E0B\u8F7D \u2192 \u4E5D\u5BAB\u683C\u62BD\u5E27 \u2192 \u5E26\u65F6\u95F4\u6233\u5B57\u5E55 \u2192 \u5F39\u5E55\u70ED\u533A \u2192 \u97F3\u9891\u7ED3\u6784",
  "                                  (--max-chars --comments --lang --visual --no-visual --frames)",
  "  thread                          \u8BFB\u53D6\u697C\u4E2D\u697C (--oid --root --type --bvid --ps --pn)",
  "  dynamic-comments <dynamicId>    \u8BFB\u53D6\u52A8\u6001\u8BC4\u8BBA (--type --sort --ps 1-20 --pn)",
  "  msgfeed <at|reply>              \u8BFB\u53D6 @\u6211\u7684 / \u56DE\u590D\u6211\u7684 \u6D88\u606F (--ps 1-20 --pn)",
  "  dm                              --sessions | --messages --talker <id>",
  "  dm-send                        \u53D1\u9001\u79C1\u4FE1 (--to --message --dry|--go)",
  "  comment                         \u53D1\u8868\u8BC4\u8BBA (--oid --bvid --message --root --parent --type --dry|--go)",
  "  dynamic                         \u53D1\u5E03/\u5220\u9664\u52A8\u6001 (--text [--at-mid --at-name] | --rm --id <dyn_id> --dry|--go)",
  "  like                            \u70B9\u8D5E (--bvid --check --unlike --dry|--go)",
  "  fav                             \u6536\u85CF (--aid --media --del --dry|--go)",
  "  follow                          \u5173\u6CE8 (--fid --unfollow --dry|--go)",
  "  web-search                      \u8054\u7F51\u641C\u7D22 (--q <\u5173\u952E\u8BCD> --limit 1-10)",
  "  web-read                        \u8BFB\u7F51\u9875\u6B63\u6587 (--url <\u94FE\u63A5> --max-chars)",
  "",
  "\u901A\u7528\u9009\u9879:",
  "  --cookie-file <path>            \u51ED\u636E\u6587\u4EF6\u8DEF\u5F84",
  "  --json                          \u4EE5 JSON \u8F93\u51FA\uFF08\u9ED8\u8BA4\u5373 JSON\uFF09",
  "  --flag[=true|false]             \u5E03\u5C14\u9009\u9879\uFF1Bunlike/del/unfollow/login \u53EF\u8DDF true|false",
  "  --help                          \u663E\u793A\u5E2E\u52A9",
  ""
].join("\n");
var COMMANDS = /* @__PURE__ */ new Set([
  "auth",
  "comments",
  "popular",
  "watch",
  "watch-deep",
  "thread",
  "dynamic-comments",
  "msgfeed",
  "dm",
  "dm-send",
  "comment",
  "dynamic",
  "like",
  "fav",
  "follow",
  "web-search",
  "web-read"
]);
var REQUIRED_FLAGS = {
  thread: ["oid", "root"],
  comment: ["oid", "message"],
  "dm-send": ["to", "message"],
  dynamic: ["text"],
  like: ["bvid"],
  fav: ["aid", "media"],
  follow: ["fid"]
};
var hasValue2 = (value) => typeof value === "string" && value.trim() !== "";
var outputJson = (io, value) => io.stdout.write(JSON.stringify(value) + "\n");
function usageError(io, message) {
  io.stderr.write(`\u7528\u6CD5\u9519\u8BEF: ${message}
${USAGE}`);
  return 2;
}
function requiredError(command, flags, positional) {
  if (command === "comments" && !hasValue2(positional[0])) {
    return "comments \u9700\u8981 <bvid>";
  }
  if (command === "watch" && !hasValue2(positional[0])) {
    return "watch \u9700\u8981 <bvid>";
  }
  if (command === "dynamic-comments" && !hasValue2(positional[0])) {
    return "dynamic-comments \u9700\u8981 <dynamicId>";
  }
  if (command === "msgfeed") {
    if (!hasValue2(positional[0])) return "msgfeed \u9700\u8981 <at|reply>";
    return null;
  }
  if (command === "dm") {
    if (flags.sessions && flags.messages) {
      return "dm \u7684 --sessions \u4E0E --messages \u53EA\u80FD\u6307\u5B9A\u4E00\u4E2A";
    }
    if (!flags.sessions && !flags.messages) {
      return "dm \u9700\u8981 --sessions \u6216 --messages --talker <id>";
    }
    if (flags.messages && !hasValue2(flags.talker)) {
      return "dm --messages \u9700\u8981 --talker <id>";
    }
    return null;
  }
  if (command === "watch-deep") return hasValue2(positional[0]) ? null : "watch-deep \u9700\u8981 <bvid>";
  if (command === "dynamic") {
    if (flags.rm) return hasValue2(flags.id) ? null : "dynamic --rm \u9700\u8981 --id <dyn_id>";
    return hasValue2(flags.text) ? null : "dynamic \u9700\u8981 --text";
  }
  if (command === "web-search") return hasValue2(flags.q ?? flags.query) ? null : "web-search \u9700\u8981 --q <\u5173\u952E\u8BCD>";
  if (command === "web-read") return hasValue2(flags.url ?? positional[0]) ? null : "web-read \u9700\u8981 --url <\u94FE\u63A5>";
  const names = REQUIRED_FLAGS[command];
  if (!names) return null;
  const missing = names.filter((name) => !hasValue2(flags[name]));
  return missing.length > 0 ? `${command} \u9700\u8981 ${missing.map((name) => `--${name}`).join("\u3001")}` : null;
}
function integerFlag(value) {
  if (value === void 0) return void 0;
  if (typeof value !== "string" || value.trim() === "") return NaN;
  return Number(value);
}
async function runLogin(flags, io) {
  const requestId = newRequestId();
  try {
    const { url, qrcodeKey } = await startQrLogin();
    await renderQrToTerminal(url, io.stderr);
    const result = await pollQrLogin({ qrcodeKey });
    if (!result.done) {
      if (result.reason === "no-cookies") {
        throw new BiliError("QR_NO_COOKIES", "\u626B\u7801\u6210\u529F\u4F46\u6CA1\u6709\u8FD4\u56DE\u767B\u5F55\u51ED\u636E");
      }
      if (result.reason === "expired") {
        throw new BiliError("QR_EXPIRED", "\u4E8C\u7EF4\u7801\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55");
      }
      if (result.reason === "timeout") {
        throw new BiliError("QR_TIMEOUT", "\u7B49\u5F85\u626B\u7801\u8D85\u65F6\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55");
      }
    }
    const cookies = result.cookies;
    const cookieFile = flags["cookie-file"] ?? CRED_PATH;
    writeCredentials({
      sessdata: cookies.SESSDATA,
      bili_jct: cookies.bili_jct,
      buvid3: cookies.buvid3,
      dede_user_id: cookies.DedeUserID
    }, cookieFile);
    outputJson(io, {
      ok: true,
      code: 0,
      message: "\u767B\u5F55\u6210\u529F",
      requestId,
      data: { mid: cookies.DedeUserID ?? null }
    });
    return 0;
  } catch (error) {
    if (error && typeof error === "object" && !error.requestId) {
      error.requestId = requestId;
    }
    throw error;
  }
}
async function runCli(argv, io = { stdout: process.stdout, stderr: process.stderr }) {
  let parsed;
  try {
    parsed = parseArgs(argv);
  } catch (error) {
    if (error && typeof error === "object" && error.code === "BAD_ARGUMENTS") {
      return usageError(io, error.message);
    }
    throw error;
  }
  const { command, flags, positional } = parsed;
  if (!command || command === "help" || command === "--help") {
    io.stdout.write(USAGE);
    return 0;
  }
  if (!COMMANDS.has(command)) {
    io.stderr.write(`\u672A\u77E5\u547D\u4EE4: ${command}
${USAGE}`);
    return 2;
  }
  if (flags.help) {
    io.stdout.write(USAGE);
    return 0;
  }
  const cookieFile = flags["cookie-file"];
  if (cookieFile !== void 0 && (typeof cookieFile !== "string" || cookieFile.trim() === "")) {
    return usageError(io, "--cookie-file \u9700\u8981\u4E00\u4E2A\u6587\u4EF6\u8DEF\u5F84");
  }
  const invalidParams = requiredError(command, flags, positional);
  if (invalidParams) {
    return usageError(io, invalidParams);
  }
  if (command === "auth" && (flags.login === true || positional[0] === "login")) {
    return runLogin(flags, io);
  }
  const cookie = ["web-search", "web-read"].includes(command) ? "" : cookieHeader(readCredentials(cookieFile));
  if (command === "auth") {
    outputJson(io, await authStatus({ cookie }));
    return 0;
  }
  if (command === "popular") {
    outputJson(io, await readPopular({
      ps: integerFlag(flags.ps),
      pn: integerFlag(flags.pn),
      cookie
    }));
    return 0;
  }
  if (command === "watch-deep") {
    outputJson(io, await watchDeep({
      bvid: positional[0],
      cookie,
      keepVideo: flags["keep-video"] === true,
      maxDurationSec: integerFlag(flags["max-duration"]) ?? 0
    }));
    return 0;
  }
  if (command === "watch") {
    outputJson(io, await watchVideo({
      bvid: positional[0],
      cookie,
      maxChars: integerFlag(flags["max-chars"]),
      commentLimit: integerFlag(flags.comments),
      lang: flags.lang,
      visual: flags.visual === true || flags.visual === "true",
      frames: integerFlag(flags.frames),
      ffmpeg: typeof flags.ffmpeg === "string" ? flags.ffmpeg : void 0
    }));
    return 0;
  }
  if (command === "comments") {
    outputJson(io, await readVideoComments({
      bvid: positional[0],
      sort: flags.sort,
      ps: integerFlag(flags.ps),
      pn: integerFlag(flags.pn),
      cookie
    }));
    return 0;
  }
  if (command === "thread") {
    outputJson(io, await readThread({
      oid: flags.oid,
      root: flags.root,
      type: integerFlag(flags.type),
      bvid: flags.bvid,
      ps: integerFlag(flags.ps),
      pn: integerFlag(flags.pn),
      cookie
    }));
    return 0;
  }
  if (command === "dynamic-comments") {
    outputJson(io, await readDynamicComments({
      dynamicId: positional[0],
      type: integerFlag(flags.type),
      sort: flags.sort,
      ps: integerFlag(flags.ps),
      pn: integerFlag(flags.pn),
      cookie
    }));
    return 0;
  }
  if (command === "dm") {
    if (flags.sessions) {
      outputJson(io, await listSessions({ cookie }));
    } else {
      outputJson(io, await readMessages({
        cookie,
        talkerId: flags.talker,
        sessionType: Number(flags["session-type"] ?? 1),
        size: Number(flags.size ?? 20)
      }));
    }
    return 0;
  }
  if (command === "msgfeed") {
    outputJson(io, await readMsgfeed({
      kind: positional[0],
      ps: integerFlag(flags.ps) ?? 20,
      pn: integerFlag(flags.pn) ?? 1,
      cookie
    }));
    return 0;
  }
  if (command === "dm-send") {
    outputJson(io, await sendDm({
      toUid: flags.to,
      message: flags.message,
      dry: flags.dry,
      go: flags.go,
      cookie
    }));
    return 0;
  }
  if (command === "comment") {
    outputJson(io, await postComment({
      oid: flags.oid,
      bvid: flags.bvid,
      message: flags.message,
      root: flags.root,
      parent: flags.parent,
      type: integerFlag(flags.type),
      atNameToMid: flags["at-mid"] && flags["at-name"] ? { [flags["at-name"]]: flags["at-mid"] } : void 0,
      dry: flags.dry,
      go: flags.go,
      cookie
    }));
    return 0;
  }
  if (command === "dynamic") {
    if (flags.rm) {
      outputJson(io, await removeDynamic({
        dynamicId: flags.id,
        dry: flags.dry,
        go: flags.go,
        cookie
      }));
      return 0;
    }
    outputJson(io, await postDynamic({
      text: flags.text,
      atMid: flags["at-mid"],
      atName: flags["at-name"],
      dry: flags.dry,
      go: flags.go,
      cookie
    }));
    return 0;
  }
  if (command === "like") {
    outputJson(io, await decideLike({
      bvid: flags.bvid,
      check: flags.check,
      dry: flags.dry,
      go: flags.go,
      like: !flags.unlike,
      cookie
    }));
    return 0;
  }
  if (command === "fav") {
    outputJson(io, await dealFavorite({
      aid: flags.aid,
      mediaId: flags.media,
      add: !flags.del,
      dry: flags.dry,
      go: flags.go,
      cookie
    }));
    return 0;
  }
  if (command === "web-search") {
    outputJson(io, await webSearch({
      query: flags.q ?? flags.query,
      limit: integerFlag(flags.limit) ?? 5
    }));
    return 0;
  }
  if (command === "web-read") {
    outputJson(io, await webRead({
      url: flags.url ?? positional[0],
      maxChars: integerFlag(flags["max-chars"]) ?? 2e3
    }));
    return 0;
  }
  if (command === "follow") {
    outputJson(io, await modifyFollow({
      fid: flags.fid,
      follow: !flags.unfollow,
      dry: flags.dry,
      go: flags.go,
      cookie
    }));
    return 0;
  }
  return usageError(io, `\u547D\u4EE4\u672A\u5B9E\u73B0: ${command}`);
}

// packages/bili-tools/bin/bili.mjs
runCli(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    process.stderr.write(JSON.stringify({
      ok: false,
      code: error.code ?? "UNEXPECTED",
      message: error.message,
      retryable: error.retryable === true,
      requestId: error.requestId ?? newRequestId()
    }) + "\n");
    process.exitCode = 1;
  }
);
