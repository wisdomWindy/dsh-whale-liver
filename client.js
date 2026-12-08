/**
 * dsh-whale-liver · 直播台面板（一键开播向导版）
 *
 * 后端契约：API 前缀 /api/whale-live；配置经面板填写并落到 <dataDir>/config.json，
 * 不再要求手改 yml。本文件只做前端呈现。
 *
 * 渲染器契约：
 *   window.__ModuleLoader__.load({ id, factory(require) })
 *   ctx.slots.inject('sidebar.panellist', …) / ctx.slots.inject('main', …)
 */
window.__ModuleLoader__.load({
  id: 'dsh-whale-liver',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    const API = '/api/whale-live';
    const NS = 'dsh-whale-liver';
/* ── 内嵌 QR 生成器（qrcode-generator, MIT, Kazuhiko Arase） ── */
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

//---------------------------------------------------------------------
// qrcode
//---------------------------------------------------------------------

/**
 * qrcode
 * @param typeNumber 1 to 40
 * @param errorCorrectionLevel 'L','M','Q','H'
 */
const qrcode = function(typeNumber, errorCorrectionLevel) {

  const PAD0 = 0xEC;
  const PAD1 = 0x11;

  let _typeNumber = typeNumber;
  const _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
  let _modules = null;
  let _moduleCount = 0;
  let _dataCache = null;
  const _dataList = [];

  const _this = {};

  const makeImpl = function(test, maskPattern) {

    _moduleCount = _typeNumber * 4 + 17;
    _modules = function(moduleCount) {
      const modules = new Array(moduleCount);
      for (let row = 0; row < moduleCount; row += 1) {
        modules[row] = new Array(moduleCount);
        for (let col = 0; col < moduleCount; col += 1) {
          modules[row][col] = null;
        }
      }
      return modules;
    }(_moduleCount);

    setupPositionProbePattern(0, 0);
    setupPositionProbePattern(_moduleCount - 7, 0);
    setupPositionProbePattern(0, _moduleCount - 7);
    setupPositionAdjustPattern();
    setupTimingPattern();
    setupTypeInfo(test, maskPattern);

    if (_typeNumber >= 7) {
      setupTypeNumber(test);
    }

    if (_dataCache == null) {
      _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
    }

    mapData(_dataCache, maskPattern);
  };

  const setupPositionProbePattern = function(row, col) {

    for (let r = -1; r <= 7; r += 1) {

      if (row + r <= -1 || _moduleCount <= row + r) continue;

      for (let c = -1; c <= 7; c += 1) {

        if (col + c <= -1 || _moduleCount <= col + c) continue;

        if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
            || (0 <= c && c <= 6 && (r == 0 || r == 6) )
            || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
          _modules[row + r][col + c] = true;
        } else {
          _modules[row + r][col + c] = false;
        }
      }
    }
  };

  const getBestMaskPattern = function() {

    let minLostPoint = 0;
    let pattern = 0;

    for (let i = 0; i < 8; i += 1) {

      makeImpl(true, i);

      const lostPoint = QRUtil.getLostPoint(_this);

      if (i == 0 || minLostPoint > lostPoint) {
        minLostPoint = lostPoint;
        pattern = i;
      }
    }

    return pattern;
  };

  const setupTimingPattern = function() {

    for (let r = 8; r < _moduleCount - 8; r += 1) {
      if (_modules[r][6] != null) {
        continue;
      }
      _modules[r][6] = (r % 2 == 0);
    }

    for (let c = 8; c < _moduleCount - 8; c += 1) {
      if (_modules[6][c] != null) {
        continue;
      }
      _modules[6][c] = (c % 2 == 0);
    }
  };

  const setupPositionAdjustPattern = function() {

    const pos = QRUtil.getPatternPosition(_typeNumber);

    for (let i = 0; i < pos.length; i += 1) {

      for (let j = 0; j < pos.length; j += 1) {

        const row = pos[i];
        const col = pos[j];

        if (_modules[row][col] != null) {
          continue;
        }

        for (let r = -2; r <= 2; r += 1) {

          for (let c = -2; c <= 2; c += 1) {

            if (r == -2 || r == 2 || c == -2 || c == 2
                || (r == 0 && c == 0) ) {
              _modules[row + r][col + c] = true;
            } else {
              _modules[row + r][col + c] = false;
            }
          }
        }
      }
    }
  };

  const setupTypeNumber = function(test) {

    const bits = QRUtil.getBCHTypeNumber(_typeNumber);

    for (let i = 0; i < 18; i += 1) {
      const mod = (!test && ( (bits >> i) & 1) == 1);
      _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
    }

    for (let i = 0; i < 18; i += 1) {
      const mod = (!test && ( (bits >> i) & 1) == 1);
      _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
    }
  };

  const setupTypeInfo = function(test, maskPattern) {

    const data = (_errorCorrectionLevel << 3) | maskPattern;
    const bits = QRUtil.getBCHTypeInfo(data);

    // vertical
    for (let i = 0; i < 15; i += 1) {

      const mod = (!test && ( (bits >> i) & 1) == 1);

      if (i < 6) {
        _modules[i][8] = mod;
      } else if (i < 8) {
        _modules[i + 1][8] = mod;
      } else {
        _modules[_moduleCount - 15 + i][8] = mod;
      }
    }

    // horizontal
    for (let i = 0; i < 15; i += 1) {

      const mod = (!test && ( (bits >> i) & 1) == 1);

      if (i < 8) {
        _modules[8][_moduleCount - i - 1] = mod;
      } else if (i < 9) {
        _modules[8][15 - i - 1 + 1] = mod;
      } else {
        _modules[8][15 - i - 1] = mod;
      }
    }

    // fixed module
    _modules[_moduleCount - 8][8] = (!test);
  };

  const mapData = function(data, maskPattern) {

    let inc = -1;
    let row = _moduleCount - 1;
    let bitIndex = 7;
    let byteIndex = 0;
    const maskFunc = QRUtil.getMaskFunction(maskPattern);

    for (let col = _moduleCount - 1; col > 0; col -= 2) {

      if (col == 6) col -= 1;

      while (true) {

        for (let c = 0; c < 2; c += 1) {

          if (_modules[row][col - c] == null) {

            let dark = false;

            if (byteIndex < data.length) {
              dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
            }

            const mask = maskFunc(row, col - c);

            if (mask) {
              dark = !dark;
            }

            _modules[row][col - c] = dark;
            bitIndex -= 1;

            if (bitIndex == -1) {
              byteIndex += 1;
              bitIndex = 7;
            }
          }
        }

        row += inc;

        if (row < 0 || _moduleCount <= row) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
  };

  const createBytes = function(buffer, rsBlocks) {

    let offset = 0;

    let maxDcCount = 0;
    let maxEcCount = 0;

    const dcdata = new Array(rsBlocks.length);
    const ecdata = new Array(rsBlocks.length);

    for (let r = 0; r < rsBlocks.length; r += 1) {

      const dcCount = rsBlocks[r].dataCount;
      const ecCount = rsBlocks[r].totalCount - dcCount;

      maxDcCount = Math.max(maxDcCount, dcCount);
      maxEcCount = Math.max(maxEcCount, ecCount);

      dcdata[r] = new Array(dcCount);

      for (let i = 0; i < dcdata[r].length; i += 1) {
        dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
      }
      offset += dcCount;

      const rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
      const rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

      const modPoly = rawPoly.mod(rsPoly);
      ecdata[r] = new Array(rsPoly.getLength() - 1);
      for (let i = 0; i < ecdata[r].length; i += 1) {
        const modIndex = i + modPoly.getLength() - ecdata[r].length;
        ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
      }
    }

    let totalCodeCount = 0;
    for (let i = 0; i < rsBlocks.length; i += 1) {
      totalCodeCount += rsBlocks[i].totalCount;
    }

    const data = new Array(totalCodeCount);
    let index = 0;

    for (let i = 0; i < maxDcCount; i += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i < dcdata[r].length) {
          data[index] = dcdata[r][i];
          index += 1;
        }
      }
    }

    for (let i = 0; i < maxEcCount; i += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i < ecdata[r].length) {
          data[index] = ecdata[r][i];
          index += 1;
        }
      }
    }

    return data;
  };

  const createData = function(typeNumber, errorCorrectionLevel, dataList) {

    const rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

    const buffer = qrBitBuffer();

    for (let i = 0; i < dataList.length; i += 1) {
      const data = dataList[i];
      buffer.put(data.getMode(), 4);
      buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
      data.write(buffer);
    }

    // calc num max data.
    let totalDataCount = 0;
    for (let i = 0; i < rsBlocks.length; i += 1) {
      totalDataCount += rsBlocks[i].dataCount;
    }

    if (buffer.getLengthInBits() > totalDataCount * 8) {
      throw 'code length overflow. ('
        + buffer.getLengthInBits()
        + '>'
        + totalDataCount * 8
        + ')';
    }

    // end code
    if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
      buffer.put(0, 4);
    }

    // padding
    while (buffer.getLengthInBits() % 8 != 0) {
      buffer.putBit(false);
    }

    // padding
    while (true) {

      if (buffer.getLengthInBits() >= totalDataCount * 8) {
        break;
      }
      buffer.put(PAD0, 8);

      if (buffer.getLengthInBits() >= totalDataCount * 8) {
        break;
      }
      buffer.put(PAD1, 8);
    }

    return createBytes(buffer, rsBlocks);
  };

  _this.addData = function(data, mode) {

    mode = mode || 'Byte';

    let newData = null;

    switch(mode) {
    case 'Numeric' :
      newData = qrNumber(data);
      break;
    case 'Alphanumeric' :
      newData = qrAlphaNum(data);
      break;
    case 'Byte' :
      newData = qr8BitByte(data);
      break;
    case 'Kanji' :
      newData = qrKanji(data);
      break;
    default :
      throw 'mode:' + mode;
    }

    _dataList.push(newData);
    _dataCache = null;
  };

  _this.isDark = function(row, col) {
    if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
      throw row + ',' + col;
    }
    return _modules[row][col];
  };

  _this.getModuleCount = function() {
    return _moduleCount;
  };

  _this.make = function() {
    if (_typeNumber < 1) {
      let typeNumber = 1;

      for (; typeNumber < 40; typeNumber++) {
        const rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
        const buffer = qrBitBuffer();

        for (let i = 0; i < _dataList.length; i++) {
          const data = _dataList[i];
          buffer.put(data.getMode(), 4);
          buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
          data.write(buffer);
        }

        let totalDataCount = 0;
        for (let i = 0; i < rsBlocks.length; i++) {
          totalDataCount += rsBlocks[i].dataCount;
        }

        if (buffer.getLengthInBits() <= totalDataCount * 8) {
          break;
        }
      }

      _typeNumber = typeNumber;
    }

    makeImpl(false, getBestMaskPattern() );
  };

  _this.createTableTag = function(cellSize, margin) {

    cellSize = cellSize || 2;
    margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

    let qrHtml = '';

    qrHtml += '<table style="';
    qrHtml += ' border-width: 0px; border-style: none;';
    qrHtml += ' border-collapse: collapse;';
    qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
    qrHtml += '">';
    qrHtml += '<tbody>';

    for (let r = 0; r < _this.getModuleCount(); r += 1) {

      qrHtml += '<tr>';

      for (let c = 0; c < _this.getModuleCount(); c += 1) {
        qrHtml += '<td style="';
        qrHtml += ' border-width: 0px; border-style: none;';
        qrHtml += ' border-collapse: collapse;';
        qrHtml += ' padding: 0px; margin: 0px;';
        qrHtml += ' width: ' + cellSize + 'px;';
        qrHtml += ' height: ' + cellSize + 'px;';
        qrHtml += ' background-color: ';
        qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
        qrHtml += ';';
        qrHtml += '"/>';
      }

      qrHtml += '</tr>';
    }

    qrHtml += '</tbody>';
    qrHtml += '</table>';

    return qrHtml;
  };

  _this.createSvgTag = function(cellSize, margin, alt, title) {

    let opts = {};
    if (typeof arguments[0] == 'object') {
      // Called by options.
      opts = arguments[0];
      // overwrite cellSize and margin.
      cellSize = opts.cellSize;
      margin = opts.margin;
      alt = opts.alt;
      title = opts.title;
    }

    cellSize = cellSize || 2;
    margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

    // Compose alt property surrogate
    alt = (typeof alt === 'string') ? {text: alt} : alt || {};
    alt.text = alt.text || null;
    alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

    // Compose title property surrogate
    title = (typeof title === 'string') ? {text: title} : title || {};
    title.text = title.text || null;
    title.id = (title.text) ? title.id || 'qrcode-title' : null;

    const size = _this.getModuleCount() * cellSize + margin * 2;
    let c, mc, r, mr, qrSvg='', rect;

    rect = 'l' + cellSize + ',0 0,' + cellSize +
      ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

    qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
    qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
    qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
    qrSvg += ' preserveAspectRatio="xMinYMin meet"';
    qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
        escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
    qrSvg += '>';
    qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
        escapeXml(title.text) + '</title>' : '';
    qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
        escapeXml(alt.text) + '</description>' : '';
    qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
    qrSvg += '<path d="';

    for (r = 0; r < _this.getModuleCount(); r += 1) {
      mr = r * cellSize + margin;
      for (c = 0; c < _this.getModuleCount(); c += 1) {
        if (_this.isDark(r, c) ) {
          mc = c*cellSize+margin;
          qrSvg += 'M' + mc + ',' + mr + rect;
        }
      }
    }

    qrSvg += '" stroke="transparent" fill="black"/>';
    qrSvg += '</svg>';

    return qrSvg;
  };

  _this.createDataURL = function(cellSize, margin) {

    cellSize = cellSize || 2;
    margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;

    return createDataURL(size, size, function(x, y) {
      if (min <= x && x < max && min <= y && y < max) {
        const c = Math.floor( (x - min) / cellSize);
        const r = Math.floor( (y - min) / cellSize);
        return _this.isDark(r, c)? 0 : 1;
      } else {
        return 1;
      }
    } );
  };

  _this.createImgTag = function(cellSize, margin, alt) {

    cellSize = cellSize || 2;
    margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

    const size = _this.getModuleCount() * cellSize + margin * 2;

    let img = '';
    img += '<img';
    img += '\u0020src="';
    img += _this.createDataURL(cellSize, margin);
    img += '"';
    img += '\u0020width="';
    img += size;
    img += '"';
    img += '\u0020height="';
    img += size;
    img += '"';
    if (alt) {
      img += '\u0020alt="';
      img += escapeXml(alt);
      img += '"';
    }
    img += '/>';

    return img;
  };

  const escapeXml = function(s) {
    let escaped = '';
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charAt(i);
      switch(c) {
      case '<': escaped += '&lt;'; break;
      case '>': escaped += '&gt;'; break;
      case '&': escaped += '&amp;'; break;
      case '"': escaped += '&quot;'; break;
      default : escaped += c; break;
      }
    }
    return escaped;
  };

  const _createHalfASCII = function(margin) {
    const cellSize = 1;
    margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;

    let y, x, r1, r2, p;

    const blocks = {
      '██': '█',
      '█ ': '▀',
      ' █': '▄',
      '  ': ' '
    };

    const blocksLastLineNoMargin = {
      '██': '▀',
      '█ ': '▀',
      ' █': ' ',
      '  ': ' '
    };

    let ascii = '';
    for (y = 0; y < size; y += 2) {
      r1 = Math.floor((y - min) / cellSize);
      r2 = Math.floor((y + 1 - min) / cellSize);
      for (x = 0; x < size; x += 1) {
        p = '█';

        if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
          p = ' ';
        }

        if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
          p += ' ';
        }
        else {
          p += '█';
        }

        // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
        ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
      }

      ascii += '\n';
    }

    if (size % 2 && margin > 0) {
      return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
    }

    return ascii.substring(0, ascii.length-1);
  };

  _this.createASCII = function(cellSize, margin) {
    cellSize = cellSize || 1;

    if (cellSize < 2) {
      return _createHalfASCII(margin);
    }

    cellSize -= 1;
    margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;

    let y, x, r, p;

    const white = Array(cellSize+1).join('██');
    const black = Array(cellSize+1).join('  ');

    let ascii = '';
    let line = '';
    for (y = 0; y < size; y += 1) {
      r = Math.floor( (y - min) / cellSize);
      line = '';
      for (x = 0; x < size; x += 1) {
        p = 1;

        if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
          p = 0;
        }

        // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
        line += p ? white : black;
      }

      for (r = 0; r < cellSize; r += 1) {
        ascii += line + '\n';
      }
    }

    return ascii.substring(0, ascii.length-1);
  };

  _this.renderTo2dContext = function(context, cellSize) {
    cellSize = cellSize || 2;
    const length = _this.getModuleCount();
    for (let row = 0; row < length; row++) {
      for (let col = 0; col < length; col++) {
        context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
        context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
      }
    }
  }

  return _this;
};

//---------------------------------------------------------------------
// qrcode.stringToBytes
//---------------------------------------------------------------------

qrcode.stringToBytes = function(s) {
  const bytes = [];
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    bytes.push(c & 0xff);
  }
  return bytes;
};

//---------------------------------------------------------------------
// qrcode.createStringToBytes
//---------------------------------------------------------------------

/**
 * @param unicodeData base64 string of byte array.
 * [16bit Unicode],[16bit Bytes], ...
 * @param numChars
 */
qrcode.createStringToBytes = function(unicodeData, numChars) {

  // create conversion map.

  const unicodeMap = function() {

    const bin = base64DecodeInputStream(unicodeData);
    const read = function() {
      const b = bin.read();
      if (b == -1) throw 'eof';
      return b;
    };

    let count = 0;
    const unicodeMap = {};
    while (true) {
      const b0 = bin.read();
      if (b0 == -1) break;
      const b1 = read();
      const b2 = read();
      const b3 = read();
      const k = String.fromCharCode( (b0 << 8) | b1);
      const v = (b2 << 8) | b3;
      unicodeMap[k] = v;
      count += 1;
    }
    if (count != numChars) {
      throw count + ' != ' + numChars;
    }

    return unicodeMap;
  }();

  const unknownChar = '?'.charCodeAt(0);

  return function(s) {
    const bytes = [];
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charCodeAt(i);
      if (c < 128) {
        bytes.push(c);
      } else {
        const b = unicodeMap[s.charAt(i)];
        if (typeof b == 'number') {
          if ( (b & 0xff) == b) {
            // 1byte
            bytes.push(b);
          } else {
            // 2bytes
            bytes.push(b >>> 8);
            bytes.push(b & 0xff);
          }
        } else {
          bytes.push(unknownChar);
        }
      }
    }
    return bytes;
  };
};

//---------------------------------------------------------------------
// QRMode
//---------------------------------------------------------------------

const QRMode = {
  MODE_NUMBER :    1 << 0,
  MODE_ALPHA_NUM : 1 << 1,
  MODE_8BIT_BYTE : 1 << 2,
  MODE_KANJI :     1 << 3
};

//---------------------------------------------------------------------
// QRErrorCorrectionLevel
//---------------------------------------------------------------------

const QRErrorCorrectionLevel = {
  L : 1,
  M : 0,
  Q : 3,
  H : 2
};

//---------------------------------------------------------------------
// QRMaskPattern
//---------------------------------------------------------------------

const QRMaskPattern = {
  PATTERN000 : 0,
  PATTERN001 : 1,
  PATTERN010 : 2,
  PATTERN011 : 3,
  PATTERN100 : 4,
  PATTERN101 : 5,
  PATTERN110 : 6,
  PATTERN111 : 7
};

//---------------------------------------------------------------------
// QRUtil
//---------------------------------------------------------------------

const QRUtil = function() {

  const PATTERN_POSITION_TABLE = [
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90],
    [6, 28, 50, 72, 94],
    [6, 26, 50, 74, 98],
    [6, 30, 54, 78, 102],
    [6, 28, 54, 80, 106],
    [6, 32, 58, 84, 110],
    [6, 30, 58, 86, 114],
    [6, 34, 62, 90, 118],
    [6, 26, 50, 74, 98, 122],
    [6, 30, 54, 78, 102, 126],
    [6, 26, 52, 78, 104, 130],
    [6, 30, 56, 82, 108, 134],
    [6, 34, 60, 86, 112, 138],
    [6, 30, 58, 86, 114, 142],
    [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150],
    [6, 24, 50, 76, 102, 128, 154],
    [6, 28, 54, 80, 106, 132, 158],
    [6, 32, 58, 84, 110, 136, 162],
    [6, 26, 54, 82, 110, 138, 166],
    [6, 30, 58, 86, 114, 142, 170]
  ];
  const G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
  const G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
  const G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

  const _this = {};

  const getBCHDigit = function(data) {
    let digit = 0;
    while (data != 0) {
      digit += 1;
      data >>>= 1;
    }
    return digit;
  };

  _this.getBCHTypeInfo = function(data) {
    let d = data << 10;
    while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
      d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
    }
    return ( (data << 10) | d) ^ G15_MASK;
  };

  _this.getBCHTypeNumber = function(data) {
    let d = data << 12;
    while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
      d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
    }
    return (data << 12) | d;
  };

  _this.getPatternPosition = function(typeNumber) {
    return PATTERN_POSITION_TABLE[typeNumber - 1];
  };

  _this.getMaskFunction = function(maskPattern) {

    switch (maskPattern) {

    case QRMaskPattern.PATTERN000 :
      return function(i, j) { return (i + j) % 2 == 0; };
    case QRMaskPattern.PATTERN001 :
      return function(i, j) { return i % 2 == 0; };
    case QRMaskPattern.PATTERN010 :
      return function(i, j) { return j % 3 == 0; };
    case QRMaskPattern.PATTERN011 :
      return function(i, j) { return (i + j) % 3 == 0; };
    case QRMaskPattern.PATTERN100 :
      return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
    case QRMaskPattern.PATTERN101 :
      return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
    case QRMaskPattern.PATTERN110 :
      return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
    case QRMaskPattern.PATTERN111 :
      return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

    default :
      throw 'bad maskPattern:' + maskPattern;
    }
  };

  _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
    let a = qrPolynomial([1], 0);
    for (let i = 0; i < errorCorrectLength; i += 1) {
      a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
    }
    return a;
  };

  _this.getLengthInBits = function(mode, type) {

    if (1 <= type && type < 10) {

      // 1 - 9

      switch(mode) {
      case QRMode.MODE_NUMBER    : return 10;
      case QRMode.MODE_ALPHA_NUM : return 9;
      case QRMode.MODE_8BIT_BYTE : return 8;
      case QRMode.MODE_KANJI     : return 8;
      default :
        throw 'mode:' + mode;
      }

    } else if (type < 27) {

      // 10 - 26

      switch(mode) {
      case QRMode.MODE_NUMBER    : return 12;
      case QRMode.MODE_ALPHA_NUM : return 11;
      case QRMode.MODE_8BIT_BYTE : return 16;
      case QRMode.MODE_KANJI     : return 10;
      default :
        throw 'mode:' + mode;
      }

    } else if (type < 41) {

      // 27 - 40

      switch(mode) {
      case QRMode.MODE_NUMBER    : return 14;
      case QRMode.MODE_ALPHA_NUM : return 13;
      case QRMode.MODE_8BIT_BYTE : return 16;
      case QRMode.MODE_KANJI     : return 12;
      default :
        throw 'mode:' + mode;
      }

    } else {
      throw 'type:' + type;
    }
  };

  _this.getLostPoint = function(qrcode) {

    const moduleCount = qrcode.getModuleCount();

    let lostPoint = 0;

    // LEVEL1

    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount; col += 1) {

        let sameCount = 0;
        const dark = qrcode.isDark(row, col);

        for (let r = -1; r <= 1; r += 1) {

          if (row + r < 0 || moduleCount <= row + r) {
            continue;
          }

          for (let c = -1; c <= 1; c += 1) {

            if (col + c < 0 || moduleCount <= col + c) {
              continue;
            }

            if (r == 0 && c == 0) {
              continue;
            }

            if (dark == qrcode.isDark(row + r, col + c) ) {
              sameCount += 1;
            }
          }
        }

        if (sameCount > 5) {
          lostPoint += (3 + sameCount - 5);
        }
      }
    };

    // LEVEL2

    for (let row = 0; row < moduleCount - 1; row += 1) {
      for (let col = 0; col < moduleCount - 1; col += 1) {
        let count = 0;
        if (qrcode.isDark(row, col) ) count += 1;
        if (qrcode.isDark(row + 1, col) ) count += 1;
        if (qrcode.isDark(row, col + 1) ) count += 1;
        if (qrcode.isDark(row + 1, col + 1) ) count += 1;
        if (count == 0 || count == 4) {
          lostPoint += 3;
        }
      }
    }

    // LEVEL3

    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount - 6; col += 1) {
        if (qrcode.isDark(row, col)
            && !qrcode.isDark(row, col + 1)
            &&  qrcode.isDark(row, col + 2)
            &&  qrcode.isDark(row, col + 3)
            &&  qrcode.isDark(row, col + 4)
            && !qrcode.isDark(row, col + 5)
            &&  qrcode.isDark(row, col + 6) ) {
          lostPoint += 40;
        }
      }
    }

    for (let col = 0; col < moduleCount; col += 1) {
      for (let row = 0; row < moduleCount - 6; row += 1) {
        if (qrcode.isDark(row, col)
            && !qrcode.isDark(row + 1, col)
            &&  qrcode.isDark(row + 2, col)
            &&  qrcode.isDark(row + 3, col)
            &&  qrcode.isDark(row + 4, col)
            && !qrcode.isDark(row + 5, col)
            &&  qrcode.isDark(row + 6, col) ) {
          lostPoint += 40;
        }
      }
    }

    // LEVEL4

    let darkCount = 0;

    for (let col = 0; col < moduleCount; col += 1) {
      for (let row = 0; row < moduleCount; row += 1) {
        if (qrcode.isDark(row, col) ) {
          darkCount += 1;
        }
      }
    }

    const ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
    lostPoint += ratio * 10;

    return lostPoint;
  };

  return _this;
}();

//---------------------------------------------------------------------
// QRMath
//---------------------------------------------------------------------

const QRMath = function() {

  const EXP_TABLE = new Array(256);
  const LOG_TABLE = new Array(256);

  // initialize tables
  for (let i = 0; i < 8; i += 1) {
    EXP_TABLE[i] = 1 << i;
  }
  for (let i = 8; i < 256; i += 1) {
    EXP_TABLE[i] = EXP_TABLE[i - 4]
      ^ EXP_TABLE[i - 5]
      ^ EXP_TABLE[i - 6]
      ^ EXP_TABLE[i - 8];
  }
  for (let i = 0; i < 255; i += 1) {
    LOG_TABLE[EXP_TABLE[i] ] = i;
  }

  const _this = {};

  _this.glog = function(n) {

    if (n < 1) {
      throw 'glog(' + n + ')';
    }

    return LOG_TABLE[n];
  };

  _this.gexp = function(n) {

    while (n < 0) {
      n += 255;
    }

    while (n >= 256) {
      n -= 255;
    }

    return EXP_TABLE[n];
  };

  return _this;
}();

//---------------------------------------------------------------------
// qrPolynomial
//---------------------------------------------------------------------

const qrPolynomial = function(num, shift) {

  if (typeof num.length == 'undefined') {
    throw num.length + '/' + shift;
  }

  const _num = function() {
    let offset = 0;
    while (offset < num.length && num[offset] == 0) {
      offset += 1;
    }
    const _num = new Array(num.length - offset + shift);
    for (let i = 0; i < num.length - offset; i += 1) {
      _num[i] = num[i + offset];
    }
    return _num;
  }();

  const _this = {};

  _this.getAt = function(index) {
    return _num[index];
  };

  _this.getLength = function() {
    return _num.length;
  };

  _this.multiply = function(e) {

    const num = new Array(_this.getLength() + e.getLength() - 1);

    for (let i = 0; i < _this.getLength(); i += 1) {
      for (let j = 0; j < e.getLength(); j += 1) {
        num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
      }
    }

    return qrPolynomial(num, 0);
  };

  _this.mod = function(e) {

    if (_this.getLength() - e.getLength() < 0) {
      return _this;
    }

    const ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

    const num = new Array(_this.getLength() );
    for (let i = 0; i < _this.getLength(); i += 1) {
      num[i] = _this.getAt(i);
    }

    for (let i = 0; i < e.getLength(); i += 1) {
      num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
    }

    // recursive call
    return qrPolynomial(num, 0).mod(e);
  };

  return _this;
};

//---------------------------------------------------------------------
// QRRSBlock
//---------------------------------------------------------------------

const QRRSBlock = function() {

  const RS_BLOCK_TABLE = [

    // L
    // M
    // Q
    // H

    // 1
    [1, 26, 19],
    [1, 26, 16],
    [1, 26, 13],
    [1, 26, 9],

    // 2
    [1, 44, 34],
    [1, 44, 28],
    [1, 44, 22],
    [1, 44, 16],

    // 3
    [1, 70, 55],
    [1, 70, 44],
    [2, 35, 17],
    [2, 35, 13],

    // 4
    [1, 100, 80],
    [2, 50, 32],
    [2, 50, 24],
    [4, 25, 9],

    // 5
    [1, 134, 108],
    [2, 67, 43],
    [2, 33, 15, 2, 34, 16],
    [2, 33, 11, 2, 34, 12],

    // 6
    [2, 86, 68],
    [4, 43, 27],
    [4, 43, 19],
    [4, 43, 15],

    // 7
    [2, 98, 78],
    [4, 49, 31],
    [2, 32, 14, 4, 33, 15],
    [4, 39, 13, 1, 40, 14],

    // 8
    [2, 121, 97],
    [2, 60, 38, 2, 61, 39],
    [4, 40, 18, 2, 41, 19],
    [4, 40, 14, 2, 41, 15],

    // 9
    [2, 146, 116],
    [3, 58, 36, 2, 59, 37],
    [4, 36, 16, 4, 37, 17],
    [4, 36, 12, 4, 37, 13],

    // 10
    [2, 86, 68, 2, 87, 69],
    [4, 69, 43, 1, 70, 44],
    [6, 43, 19, 2, 44, 20],
    [6, 43, 15, 2, 44, 16],

    // 11
    [4, 101, 81],
    [1, 80, 50, 4, 81, 51],
    [4, 50, 22, 4, 51, 23],
    [3, 36, 12, 8, 37, 13],

    // 12
    [2, 116, 92, 2, 117, 93],
    [6, 58, 36, 2, 59, 37],
    [4, 46, 20, 6, 47, 21],
    [7, 42, 14, 4, 43, 15],

    // 13
    [4, 133, 107],
    [8, 59, 37, 1, 60, 38],
    [8, 44, 20, 4, 45, 21],
    [12, 33, 11, 4, 34, 12],

    // 14
    [3, 145, 115, 1, 146, 116],
    [4, 64, 40, 5, 65, 41],
    [11, 36, 16, 5, 37, 17],
    [11, 36, 12, 5, 37, 13],

    // 15
    [5, 109, 87, 1, 110, 88],
    [5, 65, 41, 5, 66, 42],
    [5, 54, 24, 7, 55, 25],
    [11, 36, 12, 7, 37, 13],

    // 16
    [5, 122, 98, 1, 123, 99],
    [7, 73, 45, 3, 74, 46],
    [15, 43, 19, 2, 44, 20],
    [3, 45, 15, 13, 46, 16],

    // 17
    [1, 135, 107, 5, 136, 108],
    [10, 74, 46, 1, 75, 47],
    [1, 50, 22, 15, 51, 23],
    [2, 42, 14, 17, 43, 15],

    // 18
    [5, 150, 120, 1, 151, 121],
    [9, 69, 43, 4, 70, 44],
    [17, 50, 22, 1, 51, 23],
    [2, 42, 14, 19, 43, 15],

    // 19
    [3, 141, 113, 4, 142, 114],
    [3, 70, 44, 11, 71, 45],
    [17, 47, 21, 4, 48, 22],
    [9, 39, 13, 16, 40, 14],

    // 20
    [3, 135, 107, 5, 136, 108],
    [3, 67, 41, 13, 68, 42],
    [15, 54, 24, 5, 55, 25],
    [15, 43, 15, 10, 44, 16],

    // 21
    [4, 144, 116, 4, 145, 117],
    [17, 68, 42],
    [17, 50, 22, 6, 51, 23],
    [19, 46, 16, 6, 47, 17],

    // 22
    [2, 139, 111, 7, 140, 112],
    [17, 74, 46],
    [7, 54, 24, 16, 55, 25],
    [34, 37, 13],

    // 23
    [4, 151, 121, 5, 152, 122],
    [4, 75, 47, 14, 76, 48],
    [11, 54, 24, 14, 55, 25],
    [16, 45, 15, 14, 46, 16],

    // 24
    [6, 147, 117, 4, 148, 118],
    [6, 73, 45, 14, 74, 46],
    [11, 54, 24, 16, 55, 25],
    [30, 46, 16, 2, 47, 17],

    // 25
    [8, 132, 106, 4, 133, 107],
    [8, 75, 47, 13, 76, 48],
    [7, 54, 24, 22, 55, 25],
    [22, 45, 15, 13, 46, 16],

    // 26
    [10, 142, 114, 2, 143, 115],
    [19, 74, 46, 4, 75, 47],
    [28, 50, 22, 6, 51, 23],
    [33, 46, 16, 4, 47, 17],

    // 27
    [8, 152, 122, 4, 153, 123],
    [22, 73, 45, 3, 74, 46],
    [8, 53, 23, 26, 54, 24],
    [12, 45, 15, 28, 46, 16],

    // 28
    [3, 147, 117, 10, 148, 118],
    [3, 73, 45, 23, 74, 46],
    [4, 54, 24, 31, 55, 25],
    [11, 45, 15, 31, 46, 16],

    // 29
    [7, 146, 116, 7, 147, 117],
    [21, 73, 45, 7, 74, 46],
    [1, 53, 23, 37, 54, 24],
    [19, 45, 15, 26, 46, 16],

    // 30
    [5, 145, 115, 10, 146, 116],
    [19, 75, 47, 10, 76, 48],
    [15, 54, 24, 25, 55, 25],
    [23, 45, 15, 25, 46, 16],

    // 31
    [13, 145, 115, 3, 146, 116],
    [2, 74, 46, 29, 75, 47],
    [42, 54, 24, 1, 55, 25],
    [23, 45, 15, 28, 46, 16],

    // 32
    [17, 145, 115],
    [10, 74, 46, 23, 75, 47],
    [10, 54, 24, 35, 55, 25],
    [19, 45, 15, 35, 46, 16],

    // 33
    [17, 145, 115, 1, 146, 116],
    [14, 74, 46, 21, 75, 47],
    [29, 54, 24, 19, 55, 25],
    [11, 45, 15, 46, 46, 16],

    // 34
    [13, 145, 115, 6, 146, 116],
    [14, 74, 46, 23, 75, 47],
    [44, 54, 24, 7, 55, 25],
    [59, 46, 16, 1, 47, 17],

    // 35
    [12, 151, 121, 7, 152, 122],
    [12, 75, 47, 26, 76, 48],
    [39, 54, 24, 14, 55, 25],
    [22, 45, 15, 41, 46, 16],

    // 36
    [6, 151, 121, 14, 152, 122],
    [6, 75, 47, 34, 76, 48],
    [46, 54, 24, 10, 55, 25],
    [2, 45, 15, 64, 46, 16],

    // 37
    [17, 152, 122, 4, 153, 123],
    [29, 74, 46, 14, 75, 47],
    [49, 54, 24, 10, 55, 25],
    [24, 45, 15, 46, 46, 16],

    // 38
    [4, 152, 122, 18, 153, 123],
    [13, 74, 46, 32, 75, 47],
    [48, 54, 24, 14, 55, 25],
    [42, 45, 15, 32, 46, 16],

    // 39
    [20, 147, 117, 4, 148, 118],
    [40, 75, 47, 7, 76, 48],
    [43, 54, 24, 22, 55, 25],
    [10, 45, 15, 67, 46, 16],

    // 40
    [19, 148, 118, 6, 149, 119],
    [18, 75, 47, 31, 76, 48],
    [34, 54, 24, 34, 55, 25],
    [20, 45, 15, 61, 46, 16]
  ];

  const qrRSBlock = function(totalCount, dataCount) {
    const _this = {};
    _this.totalCount = totalCount;
    _this.dataCount = dataCount;
    return _this;
  };

  const _this = {};

  const getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

    switch(errorCorrectionLevel) {
    case QRErrorCorrectionLevel.L :
      return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
    case QRErrorCorrectionLevel.M :
      return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
    case QRErrorCorrectionLevel.Q :
      return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
    case QRErrorCorrectionLevel.H :
      return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
    default :
      return undefined;
    }
  };

  _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

    const rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

    if (typeof rsBlock == 'undefined') {
      throw 'bad rs block @ typeNumber:' + typeNumber +
          '/errorCorrectionLevel:' + errorCorrectionLevel;
    }

    const length = rsBlock.length / 3;

    const list = [];

    for (let i = 0; i < length; i += 1) {

      const count = rsBlock[i * 3 + 0];
      const totalCount = rsBlock[i * 3 + 1];
      const dataCount = rsBlock[i * 3 + 2];

      for (let j = 0; j < count; j += 1) {
        list.push(qrRSBlock(totalCount, dataCount) );
      }
    }

    return list;
  };

  return _this;
}();

//---------------------------------------------------------------------
// qrBitBuffer
//---------------------------------------------------------------------

const qrBitBuffer = function() {

  const _buffer = [];
  let _length = 0;

  const _this = {};

  _this.getBuffer = function() {
    return _buffer;
  };

  _this.getAt = function(index) {
    const bufIndex = Math.floor(index / 8);
    return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
  };

  _this.put = function(num, length) {
    for (let i = 0; i < length; i += 1) {
      _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
    }
  };

  _this.getLengthInBits = function() {
    return _length;
  };

  _this.putBit = function(bit) {

    const bufIndex = Math.floor(_length / 8);
    if (_buffer.length <= bufIndex) {
      _buffer.push(0);
    }

    if (bit) {
      _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
    }

    _length += 1;
  };

  return _this;
};

//---------------------------------------------------------------------
// qrNumber
//---------------------------------------------------------------------

const qrNumber = function(data) {

  const _mode = QRMode.MODE_NUMBER;
  const _data = data;

  const _this = {};

  _this.getMode = function() {
    return _mode;
  };

  _this.getLength = function(buffer) {
    return _data.length;
  };

  _this.write = function(buffer) {

    const data = _data;

    let i = 0;

    while (i + 2 < data.length) {
      buffer.put(strToNum(data.substring(i, i + 3) ), 10);
      i += 3;
    }

    if (i < data.length) {
      if (data.length - i == 1) {
        buffer.put(strToNum(data.substring(i, i + 1) ), 4);
      } else if (data.length - i == 2) {
        buffer.put(strToNum(data.substring(i, i + 2) ), 7);
      }
    }
  };

  const strToNum = function(s) {
    let num = 0;
    for (let i = 0; i < s.length; i += 1) {
      num = num * 10 + chatToNum(s.charAt(i) );
    }
    return num;
  };

  const chatToNum = function(c) {
    if ('0' <= c && c <= '9') {
      return c.charCodeAt(0) - '0'.charCodeAt(0);
    }
    throw 'illegal char :' + c;
  };

  return _this;
};

//---------------------------------------------------------------------
// qrAlphaNum
//---------------------------------------------------------------------

const qrAlphaNum = function(data) {

  const _mode = QRMode.MODE_ALPHA_NUM;
  const _data = data;

  const _this = {};

  _this.getMode = function() {
    return _mode;
  };

  _this.getLength = function(buffer) {
    return _data.length;
  };

  _this.write = function(buffer) {

    const s = _data;

    let i = 0;

    while (i + 1 < s.length) {
      buffer.put(
        getCode(s.charAt(i) ) * 45 +
        getCode(s.charAt(i + 1) ), 11);
      i += 2;
    }

    if (i < s.length) {
      buffer.put(getCode(s.charAt(i) ), 6);
    }
  };

  const getCode = function(c) {

    if ('0' <= c && c <= '9') {
      return c.charCodeAt(0) - '0'.charCodeAt(0);
    } else if ('A' <= c && c <= 'Z') {
      return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
    } else {
      switch (c) {
      case '\u0020' : return 36;
      case '$' : return 37;
      case '%' : return 38;
      case '*' : return 39;
      case '+' : return 40;
      case '-' : return 41;
      case '.' : return 42;
      case '/' : return 43;
      case ':' : return 44;
      default :
        throw 'illegal char :' + c;
      }
    }
  };

  return _this;
};

//---------------------------------------------------------------------
// qr8BitByte
//---------------------------------------------------------------------

const qr8BitByte = function(data) {

  const _mode = QRMode.MODE_8BIT_BYTE;
  const _data = data;
  const _bytes = qrcode.stringToBytes(data);

  const _this = {};

  _this.getMode = function() {
    return _mode;
  };

  _this.getLength = function(buffer) {
    return _bytes.length;
  };

  _this.write = function(buffer) {
    for (let i = 0; i < _bytes.length; i += 1) {
      buffer.put(_bytes[i], 8);
    }
  };

  return _this;
};

//---------------------------------------------------------------------
// qrKanji
//---------------------------------------------------------------------

const qrKanji = function(data) {

  const _mode = QRMode.MODE_KANJI;
  const _data = data;

  const stringToBytes = qrcode.stringToBytes;
  !function(c, code) {
    // self test for sjis support.
    const test = stringToBytes(c);
    if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
      throw 'sjis not supported.';
    }
  }('\u53cb', 0x9746);

  const _bytes = stringToBytes(data);

  const _this = {};

  _this.getMode = function() {
    return _mode;
  };

  _this.getLength = function(buffer) {
    return ~~(_bytes.length / 2);
  };

  _this.write = function(buffer) {

    const data = _bytes;

    let i = 0;

    while (i + 1 < data.length) {

      let c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

      if (0x8140 <= c && c <= 0x9FFC) {
        c -= 0x8140;
      } else if (0xE040 <= c && c <= 0xEBBF) {
        c -= 0xC140;
      } else {
        throw 'illegal char at ' + (i + 1) + '/' + c;
      }

      c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

      buffer.put(c, 13);

      i += 2;
    }

    if (i < data.length) {
      throw 'illegal char at ' + (i + 1);
    }
  };

  return _this;
};

//=====================================================================
// GIF Support etc.
//

//---------------------------------------------------------------------
// byteArrayOutputStream
//---------------------------------------------------------------------

const byteArrayOutputStream = function() {

  const _bytes = [];

  const _this = {};

  _this.writeByte = function(b) {
    _bytes.push(b & 0xff);
  };

  _this.writeShort = function(i) {
    _this.writeByte(i);
    _this.writeByte(i >>> 8);
  };

  _this.writeBytes = function(b, off, len) {
    off = off || 0;
    len = len || b.length;
    for (let i = 0; i < len; i += 1) {
      _this.writeByte(b[i + off]);
    }
  };

  _this.writeString = function(s) {
    for (let i = 0; i < s.length; i += 1) {
      _this.writeByte(s.charCodeAt(i) );
    }
  };

  _this.toByteArray = function() {
    return _bytes;
  };

  _this.toString = function() {
    let s = '';
    s += '[';
    for (let i = 0; i < _bytes.length; i += 1) {
      if (i > 0) {
        s += ',';
      }
      s += _bytes[i];
    }
    s += ']';
    return s;
  };

  return _this;
};

//---------------------------------------------------------------------
// base64EncodeOutputStream
//---------------------------------------------------------------------

const base64EncodeOutputStream = function() {

  let _buffer = 0;
  let _buflen = 0;
  let _length = 0;
  let _base64 = '';

  const _this = {};

  const writeEncoded = function(b) {
    _base64 += String.fromCharCode(encode(b & 0x3f) );
  };

  const encode = function(n) {
    if (n < 0) {
      throw 'n:' + n;
    } else if (n < 26) {
      return 0x41 + n;
    } else if (n < 52) {
      return 0x61 + (n - 26);
    } else if (n < 62) {
      return 0x30 + (n - 52);
    } else if (n == 62) {
      return 0x2b;
    } else if (n == 63) {
      return 0x2f;
    } else {
      throw 'n:' + n;
    }
  };

  _this.writeByte = function(n) {

    _buffer = (_buffer << 8) | (n & 0xff);
    _buflen += 8;
    _length += 1;

    while (_buflen >= 6) {
      writeEncoded(_buffer >>> (_buflen - 6) );
      _buflen -= 6;
    }
  };

  _this.flush = function() {

    if (_buflen > 0) {
      writeEncoded(_buffer << (6 - _buflen) );
      _buffer = 0;
      _buflen = 0;
    }

    if (_length % 3 != 0) {
      // padding
      const padlen = 3 - _length % 3;
      for (let i = 0; i < padlen; i += 1) {
        _base64 += '=';
      }
    }
  };

  _this.toString = function() {
    return _base64;
  };

  return _this;
};

//---------------------------------------------------------------------
// base64DecodeInputStream
//---------------------------------------------------------------------

const base64DecodeInputStream = function(str) {

  const _str = str;
  let _pos = 0;
  let _buffer = 0;
  let _buflen = 0;

  const _this = {};

  _this.read = function() {

    while (_buflen < 8) {

      if (_pos >= _str.length) {
        if (_buflen == 0) {
          return -1;
        }
        throw 'unexpected end of file./' + _buflen;
      }

      const c = _str.charAt(_pos);
      _pos += 1;

      if (c == '=') {
        _buflen = 0;
        return -1;
      } else if (c.match(/^\s$/) ) {
        // ignore if whitespace.
        continue;
      }

      _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
      _buflen += 6;
    }

    const n = (_buffer >>> (_buflen - 8) ) & 0xff;
    _buflen -= 8;
    return n;
  };

  const decode = function(c) {
    if (0x41 <= c && c <= 0x5a) {
      return c - 0x41;
    } else if (0x61 <= c && c <= 0x7a) {
      return c - 0x61 + 26;
    } else if (0x30 <= c && c <= 0x39) {
      return c - 0x30 + 52;
    } else if (c == 0x2b) {
      return 62;
    } else if (c == 0x2f) {
      return 63;
    } else {
      throw 'c:' + c;
    }
  };

  return _this;
};

//---------------------------------------------------------------------
// gifImage (B/W)
//---------------------------------------------------------------------

const gifImage = function(width, height) {

  const _width = width;
  const _height = height;
  const _data = new Array(width * height);

  const _this = {};

  _this.setPixel = function(x, y, pixel) {
    _data[y * _width + x] = pixel;
  };

  _this.write = function(out) {

    //---------------------------------
    // GIF Signature

    out.writeString('GIF87a');

    //---------------------------------
    // Screen Descriptor

    out.writeShort(_width);
    out.writeShort(_height);

    out.writeByte(0x80); // 2bit
    out.writeByte(0);
    out.writeByte(0);

    //---------------------------------
    // Global Color Map

    // black
    out.writeByte(0x00);
    out.writeByte(0x00);
    out.writeByte(0x00);

    // white
    out.writeByte(0xff);
    out.writeByte(0xff);
    out.writeByte(0xff);

    //---------------------------------
    // Image Descriptor

    out.writeString(',');
    out.writeShort(0);
    out.writeShort(0);
    out.writeShort(_width);
    out.writeShort(_height);
    out.writeByte(0);

    //---------------------------------
    // Local Color Map

    //---------------------------------
    // Raster Data

    const lzwMinCodeSize = 2;
    const raster = getLZWRaster(lzwMinCodeSize);

    out.writeByte(lzwMinCodeSize);

    let offset = 0;

    while (raster.length - offset > 255) {
      out.writeByte(255);
      out.writeBytes(raster, offset, 255);
      offset += 255;
    }

    out.writeByte(raster.length - offset);
    out.writeBytes(raster, offset, raster.length - offset);
    out.writeByte(0x00);

    //---------------------------------
    // GIF Terminator
    out.writeString(';');
  };

  const bitOutputStream = function(out) {

    const _out = out;
    let _bitLength = 0;
    let _bitBuffer = 0;

    const _this = {};

    _this.write = function(data, length) {

      if ( (data >>> length) != 0) {
        throw 'length over';
      }

      while (_bitLength + length >= 8) {
        _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
        length -= (8 - _bitLength);
        data >>>= (8 - _bitLength);
        _bitBuffer = 0;
        _bitLength = 0;
      }

      _bitBuffer = (data << _bitLength) | _bitBuffer;
      _bitLength = _bitLength + length;
    };

    _this.flush = function() {
      if (_bitLength > 0) {
        _out.writeByte(_bitBuffer);
      }
    };

    return _this;
  };

  const getLZWRaster = function(lzwMinCodeSize) {

    const clearCode = 1 << lzwMinCodeSize;
    const endCode = (1 << lzwMinCodeSize) + 1;
    let bitLength = lzwMinCodeSize + 1;

    // Setup LZWTable
    const table = lzwTable();

    for (let i = 0; i < clearCode; i += 1) {
      table.add(String.fromCharCode(i) );
    }
    table.add(String.fromCharCode(clearCode) );
    table.add(String.fromCharCode(endCode) );

    const byteOut = byteArrayOutputStream();
    const bitOut = bitOutputStream(byteOut);

    // clear code
    bitOut.write(clearCode, bitLength);

    let dataIndex = 0;

    let s = String.fromCharCode(_data[dataIndex]);
    dataIndex += 1;

    while (dataIndex < _data.length) {

      const c = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      if (table.contains(s + c) ) {

        s = s + c;

      } else {

        bitOut.write(table.indexOf(s), bitLength);

        if (table.size() < 0xfff) {

          if (table.size() == (1 << bitLength) ) {
            bitLength += 1;
          }

          table.add(s + c);
        }

        s = c;
      }
    }

    bitOut.write(table.indexOf(s), bitLength);

    // end code
    bitOut.write(endCode, bitLength);

    bitOut.flush();

    return byteOut.toByteArray();
  };

  const lzwTable = function() {

    const _map = {};
    let _size = 0;

    const _this = {};

    _this.add = function(key) {
      if (_this.contains(key) ) {
        throw 'dup key:' + key;
      }
      _map[key] = _size;
      _size += 1;
    };

    _this.size = function() {
      return _size;
    };

    _this.indexOf = function(key) {
      return _map[key];
    };

    _this.contains = function(key) {
      return typeof _map[key] != 'undefined';
    };

    return _this;
  };

  return _this;
};

const createDataURL = function(width, height, getPixel) {
  const gif = gifImage(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      gif.setPixel(x, y, getPixel(x, y) );
    }
  }

  const b = byteArrayOutputStream();
  gif.write(b);

  const base64 = base64EncodeOutputStream();
  const bytes = b.toByteArray();
  for (let i = 0; i < bytes.length; i += 1) {
    base64.writeByte(bytes[i]);
  }
  base64.flush();

  return 'data:image/gif;base64,' + base64;
};

function renderQrSvg(text, size) {
  const q = qrcode(0, "M");
  q.addData(String(text ?? ""));
  q.make();
  const n = q.getModuleCount();
  const cell = size / n;
  const parts = [];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (q.isDark(r, c)) {
        parts.push("<rect x=\"" + (c * cell).toFixed(3) + "\" y=\"" + (r * cell).toFixed(3) + "\" width=\"" + cell.toFixed(3) + "\" height=\"" + cell.toFixed(3) + "\"/>");
      }
    }
  }
  return "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"" + size + "\" height=\"" + size + "\" viewBox=\"0 0 " + size + " " + size + "\" shape-rendering=\"crispEdges\" fill=\"#1b2246\">" + parts.join("") + "</svg>";
}


    const VOICE_PRESETS = [
      'zh-CN-XiaoyiNeural', 'zh-CN-XiaoyouNeural', 'zh-CN-XiaoxiaoNeural',
      'zh-CN-YunxiNeural', 'zh-CN-YunyangNeural', 'zh-CN-YunjianNeural',
      'zh-CN-XiaomoNeural', 'zh-CN-XiaoruiNeural', 'zh-CN-XiaochenNeural',
      'zh-CN-XiaohanNeural', 'zh-CN-XiaomengNeural', 'zh-CN-XiaoshuangNeural',
      'zh-CN-XiaoxuanNeural', 'zh-CN-XiaozhenNeural', 'zh-CN-XiaozhuangNeural',
      'zh-CN-YunxiaNeural', 'zh-CN-YunzeNeural', 'zh-CN-YunfengNeural',
      'zh-CN-YunhaoNeural', 'zh-CN-YunjieNeural', 'zh-CN-YunliNeural',
      'zh-CN-YunnaNeural', 'zh-CN-YunpengNeural', 'zh-CN-YunqingNeural',
    ];

    const DICT = {
      zh: {
        navLabel: '直播台',
        title: '鲸鱼直播台',
        subtitle: '房间 {room} · 音色 {voice}',
        open: '一键开播',
        close: '下播',
        stop: '停止播报',
        avatar: '拉起皮套',
        avatarOn: '皮套在线',
        refresh: '刷新',
        setupTitle: '开播向导',
        setupDesc: '点「一键开播」前先把必需项补齐；可选项缺了也能开播，面板会引导你补。',
        missingBlocking: '还有必需项未完成',
        save: '保存',
        saved: '已保存',
        browse: '浏览…',
        pickFailed: '选择路径失败',
        sectionRoom: '直播间（必需）',
        sectionCred: 'B 站凭据（可选）',
        sectionVoice: '语音（可选）',
        sectionGear: '皮套与推流（可选）',
        sectionPersona: '角色人设',
        fieldRoomId: '直播间号',
        fieldRoomName: '直播间名',
        roomOwner: '主播',
        roomOnline: '在线',
        roomLive: '直播中',
        roomOffline: '未开播',
        fieldCredJson: '凭据 Cookie JSON',
        credSaved: '已登录 B 站',
        credNone: '未登录，读不到弹幕',
        qrWaiting: '等待 B 站 App 扫码…',
        qrSuccess: 'B 站登录成功',
        qrReload: '刷新二维码',
        qrRetry: '重新获取',
        qrReauth: '重新扫码登录',
        qrLoading: '正在生成二维码…',
        qrScanTip: '打开 B 站 App → 右上角扫一扫',
        qrExpired: '二维码已过期，请刷新',
        fieldPython: 'Python 路径',
        pythonAuto: '已自动检测到可用解释器',
        fieldVoice: '音色',
        fieldRate: '语速',
        fieldPitch: '音调',
        fieldVtubeDir: '嘴型驱动目录',
        fieldVtsPath: 'VTS 程序路径',
        fieldObsPath: 'OBS 路径',
        fieldLivehimePath: '直播姬路径',
        fieldPersona: '人设设定',
        sectionLink: '联动与监听（可选）',
        fieldTtsBackend: '语音后端',
        ttsEdge: 'edge-tts（默认）',
        ttsCommand: '命令行脚本（qwen3-tts）',
        fieldTtsCommand: 'TTS 解释器',
        fieldTtsArgs: '参数模板',
        ttsArgsHint: '占位 {text} {voice} {out} {model} {language} {rate} {pitch}；文本走 stdin 时不传 {text}',
        fieldTtsStdin: '文本走 stdin',
        fieldTtsOutFormat: '输出格式',
        fieldTtsModel: 'TTS 模型',
        fieldTtsLanguage: '语言',
        fieldTtsInstruct: '风格指令',
        fieldTtsServerUrl: '常驻服务地址',
        fieldTtsServerPy: '服务解释器',
        fieldPetEnabled: '联动 dsh-pet 桌宠',
        fieldPetId: '桌宠 id',
        fieldPetUrl: '桌宠地址（高级）',
        fieldPetUrlHint: '留空 = 同源跟随宿主；填完整 origin 覆盖',
        fieldFilterSelf: '过滤本人发言',
        fieldDedupe: '去重窗口（秒）',
        fieldReplyGap: '同人间隔（秒）',
        linkHint: '桥接失败不打断直播；事件只转发到本机桌宠。',
        launchGear: '拉起设备',
        checkRequired: '必需',
        checkOptional: '可选',
        fill: '去填写',
        refreshSetup: '重新检测',
        pipHint: '缺 edge-tts：在 Python 环境里执行 pip install edge-tts',
        credHint: '用手机 B 站 App 扫码即可登录，登录态保存在本机，无需手动复制 Cookie。',
        stateLive: '直播中',
        stateIdle: '未开播',
        since: '{time} 开播',
        statSays: '说话',
        statDanmaku: '弹幕',
        statNotes: '笔记',
        chipPending: '候选 {n}',
        chipAvatar: '皮套在线',
        chipSpeaking: '播报中',
        chipWatching: '监听中',
        chipDanmakuErr: '弹幕源异常',
        chipPetErr: '桌宠桥接异常',
        tabLive: '本场流水',
        tabPrepare: '准备台',
        tabCandidates: '记忆候选',
        tabConsciousness: '意识卡',
        tabDiary: '观察日记',
        tabSetup: '设置',
        sayPlaceholder: '让她念一句话……',
        sayButton: '念出来',
        sayHint: '念出的话只记进本场，不会自动进入长期记忆。',
        emptyLiveTitle: '还没开播',
        emptyLiveBody: '补齐必需项后点「一键开播」，她会监听弹幕、说话、记笔记。',
        noEvents: '这一场还没有动静。',
        kindDanmaku: '弹幕',
        kindGift: '礼物',
        kindSay: '角色',
        kindNote: '笔记',
        kindMood: '心情',
        kindOpen: '开播',
        kindClose: '下播',
        prepareHint: '开播前把设备架好：VTube Studio / OBS / 直播间页面。只准备，不推流。',
        stageBtn: '拉起设备',
        diagnoseBtn: '刷新自检',
        watchStart: '监听弹幕',
        watchStop: '停止监听',
        prepareSummary: '{ok}/{total} 通过 · {failed} 项待修 · {warned} 项可选',
        stageDone: '设备已拉起（没有自动推流）。',
        groupRequired: '必备项',
        groupOptional: '可选项',
        candNote: '这里只改变候选状态；真正写进长期记忆，需要她自己再写一遍。',
        candEmpty: '还没有记忆候选。下播后挑出来的事会先排在这里。',
        candPending: '待定',
        candCommitted: '已留存',
        candRejected: '已退回',
        candCommit: '留存',
        candReject: '退回',
        candGroupDone: '已处理',
        candImportance: '重要度',
        docChars: '{chars} 字 · {time}',
        emptyDoc: '（这份还空着）',
        loading: '正在读……',
        failed: '读取失败',
        retry: '再试一次',
        said: '念完了。',
        sayFailed: '没念出来',
        actionFailed: '操作没成功',
        hint: '直播里的一切只活在 whale-live 数据目录：意识卡、观察日记、每场记录。长期记忆只收亲手挑过的那几件。',
      },
      en: {
        navLabel: 'Live desk',
        title: 'Whale live desk',
        subtitle: 'Room {room} · voice {voice}',
        open: 'Go live',
        close: 'End stream',
        stop: 'Hush',
        avatar: 'Launch avatar',
        avatarOn: 'Avatar on',
        refresh: 'Refresh',
        setupTitle: 'Setup',
        setupDesc: 'Complete required items before going live. Optional items can be filled later.',
        missingBlocking: 'Required items are still missing',
        save: 'Save',
        saved: 'Saved',
        browse: 'Browse…',
        pickFailed: 'Failed to pick path',
        sectionRoom: 'Room (required)',
        sectionCred: 'Bilibili credential (optional)',
        sectionVoice: 'Voice (optional)',
        sectionGear: 'Avatar & streaming (optional)',
        sectionPersona: 'Persona',
        fieldRoomId: 'Room ID',
        fieldRoomName: 'Room name',
        roomOwner: 'Host',
        roomOnline: 'Online',
        roomLive: 'Live',
        roomOffline: 'Offline',
        fieldCredJson: 'Cookie JSON',
        credSaved: 'Bilibili signed in',
        credNone: 'Not signed in, danmaku unavailable',
        qrWaiting: 'Waiting for Bilibili app scan…',
        qrSuccess: 'Bilibili signed in',
        qrReload: 'Refresh QR code',
        qrRetry: 'Try again',
        qrReauth: 'Re-scan to sign in',
        qrLoading: 'Generating QR code…',
        qrScanTip: 'Open the Bilibili app → scan icon in the top right',
        qrExpired: 'QR code expired, please refresh',
        fieldPython: 'Python path',
        pythonAuto: 'Auto-detected interpreter',
        fieldVoice: 'Voice',
        fieldRate: 'Rate',
        fieldPitch: 'Pitch',
        fieldVtubeDir: 'Mouth bridge dir',
        fieldVtsPath: 'VTS app path',
        fieldObsPath: 'OBS path',
        fieldLivehimePath: 'Livehime path',
        fieldPersona: 'Persona',
        sectionLink: 'Bridge & watch (optional)',
        fieldTtsBackend: 'TTS backend',
        ttsEdge: 'edge-tts (default)',
        ttsCommand: 'Command script (qwen3-tts)',
        fieldTtsCommand: 'TTS interpreter',
        fieldTtsArgs: 'Argument template',
        ttsArgsHint: 'Placeholders {text} {voice} {out} {model} {language} {rate} {pitch}; omit {text} when using stdin',
        fieldTtsStdin: 'Pass text via stdin',
        fieldTtsOutFormat: 'Output format',
        fieldTtsModel: 'TTS model',
        fieldTtsLanguage: 'Language',
        fieldTtsInstruct: 'Style instruct',
        fieldTtsServerUrl: 'Server URL',
        fieldTtsServerPy: 'Server interpreter',
        fieldPetEnabled: 'Bridge to dsh-pet',
        fieldPetId: 'Pet id',
        fieldPetUrl: 'Pet endpoint (advanced)',
        fieldPetUrlHint: 'Leave blank for same-origin; set a full origin to override',
        fieldFilterSelf: 'Filter own messages',
        fieldDedupe: 'Dedupe window (s)',
        fieldReplyGap: 'Per-user gap (s)',
        linkHint: 'Bridge failures never block the stream; events go to the local pet only.',
        launchGear: 'Launch gear',
        checkRequired: 'Required',
        checkOptional: 'Optional',
        fill: 'Fill in',
        refreshSetup: 'Re-check',
        pipHint: 'Missing edge-tts: run pip install edge-tts in your Python env',
        credHint: 'Sign in by scanning the QR code with the Bilibili mobile app. The session stays on this machine; no need to copy cookies.',
        stateLive: 'Live',
        stateIdle: 'Off air',
        since: 'since {time}',
        statSays: 'Spoken',
        statDanmaku: 'Danmaku',
        statNotes: 'Notes',
        chipPending: '{n} pending',
        chipAvatar: 'Avatar on',
        chipSpeaking: 'Speaking',
        chipWatching: 'Watching',
        chipDanmakuErr: 'Chat source error',
        chipPetErr: 'Pet bridge error',
        tabLive: 'Stream',
        tabPrepare: 'Prepare',
        tabCandidates: 'Inbox',
        tabConsciousness: 'Consciousness',
        tabDiary: 'Diary',
        tabSetup: 'Settings',
        sayPlaceholder: 'Make her say something…',
        sayButton: 'Speak',
        sayHint: 'Spoken lines only enter this stream log; they never enter memory by themselves.',
        emptyLiveTitle: 'Not on air',
        emptyLiveBody: 'Complete required items, then hit Go live. She will listen, speak and take notes.',
        noEvents: 'Nothing has happened in this stream yet.',
        kindDanmaku: 'Danmaku',
        kindGift: 'Gift',
        kindSay: 'Role',
        kindNote: 'Note',
        kindMood: 'Mood',
        kindOpen: 'Go live',
        kindClose: 'End',
        prepareHint: 'Set the gear up before going live: VTube Studio, OBS and the room page. Preparation only — nothing starts streaming.',
        stageBtn: 'Set up gear',
        diagnoseBtn: 'Re-check',
        watchStart: 'Watch chat',
        watchStop: 'Stop watching',
        prepareSummary: '{ok}/{total} passed · {failed} required · {warned} optional',
        stageDone: 'Gear is up (streaming was not started).',
        groupRequired: 'Required',
        groupOptional: 'Optional',
        candNote: 'This only changes the candidate state; writing to long-term memory is a separate step.',
        candEmpty: 'No memory candidates yet. After a stream, the few things picked land here first.',
        candPending: 'Pending',
        candCommitted: 'Filed',
        candRejected: 'Dropped',
        candCommit: 'Keep',
        candReject: 'Drop',
        candGroupDone: 'Processed',
        candImportance: 'Importance',
        docChars: '{chars} chars · {time}',
        emptyDoc: '(empty)',
        loading: 'Reading…',
        failed: 'Could not read',
        retry: 'Try again',
        said: 'Said it.',
        sayFailed: 'Could not speak',
        actionFailed: 'Action failed',
        hint: 'Everything live stays inside the whale-live data folder. Long-term memory only receives the few things hand-picked afterwards.',
      },
    };

    /* ── 工具 ─────────────────────────────────────────────── */

    function pad2(n) { return String(n).padStart(2, '0'); }

    function fmtTime(iso) {
      if (!iso) return '';
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
    }

    function fmtDay(iso) {
      if (!iso) return '';
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      return `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
    }

    function fmtDuration(startedAt) {
      if (!startedAt) return '';
      const start = new Date(startedAt).getTime();
      if (Number.isNaN(start)) return '';
      const sec = Math.max(0, Math.floor((Date.now() - start) / 1000));
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = sec % 60;
      return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
    }

    function fill(template, values) {
      return String(template ?? '').replace(/\{(\w+)\}/g, (_m, key) => (values[key] === undefined ? `{${key}}` : String(values[key])));
    }

    async function getJson(path) {
      const response = await fetch(`${API}${path}`, { cache: 'no-store', credentials: 'same-origin' });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.ok) throw new Error(body?.error || `HTTP ${response.status}`);
      return body.data;
    }

    async function postAction(action, payload = {}) {
      const response = await fetch(`${API}/action`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json', 'x-whale-live': '1' },
        body: JSON.stringify({ action, ...payload }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.ok) throw new Error(body?.error || `HTTP ${response.status}`);
      return body.data;
    }

    async function postConfig(partial) {
      const response = await fetch(`${API}/config`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json', 'x-whale-live': '1' },
        body: JSON.stringify({ partial }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.ok) throw new Error(body?.error || body?.errors?.join('；') || `HTTP ${response.status}`);
      return body.data;
    }

    /* ── 图标 ─────────────────────────────────────────────── */

    function WhaleIcon({ size = 18, active = false }) {
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, fill: 'none', 'aria-hidden': true,
        style: { display: 'block', color: active ? 'var(--dsw-alias-brand-primary,#2f6fed)' : 'currentColor' },
      }, [
        h('path', { key: 'body', d: 'M2.6 12.9c0-2.9 2.7-5 6.4-5 2.4 0 4.4.6 5.7 1.6.7.5 1.5.7 2.4.7h.4c1 0 1.8.7 1.8 1.7s-.8 1.7-1.8 1.7h-.6c-.5 2.3-3 3.9-6.4 3.9-3.9 0-7.9-1.3-7.9-4.6Z', fill: 'currentColor' }),
        h('path', { key: 'tail', d: 'M16.2 10.6c1.1-.9 2.4-1.6 3.7-1.9-.1 1.2-.6 2.2-1.3 3 .7.8 1.2 1.8 1.3 3-1.3-.3-2.6-1-3.7-1.9.7-.7.9-1.6 0-2.2Z', fill: 'currentColor' }),
        h('circle', { key: 'eye', cx: 5.6, cy: 11.6, r: 1.05, fill: 'var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-base, #fff))' }),
        h('path', { key: 'spout', d: 'M7.4 6.5c.6-.7.9-1.5.9-2.4M10 6.9c1.2-.4 2-1.1 2.4-2.1', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }),
      ]);
    }

    function IconGlyph({ name, size = 14 }) {
      const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true };
      if (name === 'play') return h('svg', common, [h('path', { d: 'M8 5.5v13l11-6.5-11-6.5Z', fill: 'currentColor' })]);
      if (name === 'stop') return h('svg', common, [h('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2, fill: 'currentColor' })]);
      if (name === 'refresh') return h('svg', common, [h('path', { d: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' })]);
      if (name === 'avatar') return h('svg', common, [h('circle', { cx: 12, cy: 8, r: 3.4, stroke: 'currentColor', strokeWidth: 1.6 }), h('path', { d: 'M5 19c1.4-3 4.1-4.5 7-4.5s5.6 1.5 7 4.5', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' })]);
      if (name === 'chat') return h('svg', common, [h('path', { d: 'M4 5h16v11H9l-5 4V5Z', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' })]);
      if (name === 'inbox') return h('svg', common, [h('path', { d: 'M4 13 6.5 6h11L20 13v5H4v-5Z', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' }), h('path', { d: 'M4 13h5l1.2 2h3.6L15 13h5', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' })]);
      if (name === 'heart') return h('svg', common, [h('path', { d: 'M12 20s-7-4.3-9-8.6C1.6 8 3.4 5 6.5 5c1.9 0 3.3 1 4.5 2.6C12.2 6 13.6 5 15.5 5 18.6 5 20.4 8 19 11.4 17 15.7 12 20 12 20Z', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' })]);
      if (name === 'book') return h('svg', common, [h('path', { d: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' }), h('path', { d: 'M8 8h7M8 12h5', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' })]);
      if (name === 'gear') return h('svg', common, [h('circle', { cx: 12, cy: 12, r: 3.2, stroke: 'currentColor', strokeWidth: 1.6 }), h('path', { d: 'M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' })]);
      return null;
    }

    /* ── 流水事件 ────────────────────────────────────────── */

    function EventRow({ row, t }) {
      const kind = row.kind || 'note';
      const labelMap = {
        danmaku: t('kindDanmaku'), gift: t('kindGift'), say: t('kindSay'),
        note: t('kindNote'), mood: t('kindMood'), open: t('kindOpen'), close: t('kindClose'),
      };
      const body = kind === 'danmaku' || kind === 'gift'
        ? `${row.user || '观众'}：${row.text || ''}`
        : row.text || '';

      if (kind === 'open' || kind === 'close') {
        return h('div', { className: `wl-sys wl-sys-${kind}` }, [
          h('span', { key: 't', className: 'wl-sys-time' }, fmtTime(row.ts)),
          h('span', { key: 'x', className: 'wl-sys-text' }, body || labelMap[kind]),
        ]);
      }

      return h('div', { className: `wl-msg wl-msg-${kind}` }, [
        h('div', { key: 'head', className: 'wl-msg-head' }, [
          h('span', { key: 'k', className: 'wl-msg-kind' }, labelMap[kind] || kind),
          h('span', { key: 't', className: 'wl-msg-time' }, fmtTime(row.ts)),
        ]),
        h('div', { key: 'b', className: 'wl-msg-body' }, body),
      ]);
    }

    /* ── 主面板 ───────────────────────────────────────────── */

    function Panel({ ctx }) {
      const t = useMemo(() => ctx.locale.bind(NS), [ctx]);
      const [state, setState] = useState(null);
      const [setup, setSetup] = useState(null);
      const [error, setError] = useState('');
      const [tab, setTab] = useState('setup');
      const [busy, setBusy] = useState('');
      const [notice, setNotice] = useState(null);
      const [draft, setDraft] = useState({});
      const [doc, setDoc] = useState({ kind: '', text: '', loading: false, error: '' });
      const [docTick, setDocTick] = useState(0);
      const [qr, setQr] = useState({ qrcodeKey: '', url: '', status: 'idle', message: '' });
      const [roomInfo, setRoomInfo] = useState(null);
      const qrTimer = useRef(null);
      const alive = useRef(true);
      const feedRef = useRef(null);

      useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

      function draftFromConfig(config = {}) {
        return {
          roomId: config.roomId ?? 0,
          roomName: config.roomName ?? '',
          pythonPath: config.pythonPath ?? '',
          voice: config.voice ?? '',
          rate: config.rate ?? '',
          pitch: config.pitch ?? '',
          vtubeDir: config.vtubeDir ?? '',
          vtsPath: config.vtsPath ?? '',
          obsPath: config.obsPath ?? '',
          livehimePath: config.livehimePath ?? '',
          persona: config.persona ?? '',
          ttsBackend: config.ttsBackend ?? 'edge',
          ttsCommand: config.ttsCommand ?? '',
          ttsArgs: config.ttsArgs ?? '',
          ttsStdin: config.ttsStdin === true,
          ttsOutFormat: config.ttsOutFormat ?? 'auto',
          ttsModel: config.ttsModel ?? '',
          ttsLanguage: config.ttsLanguage ?? 'Chinese',
          ttsInstruct: config.ttsInstruct ?? '',
          ttsServerUrl: config.ttsServerUrl ?? 'http://127.0.0.1:8799',
          ttsServerPy: config.ttsServerPy ?? '',
          petBridgeEnabled: config.petBridgeEnabled === true,
          petBridgeUrl: config.petBridgeUrl ?? '',
          petId: config.petId ?? 'main',
          filterSelf: config.filterSelf !== false,
          dedupeSeconds: config.dedupeSeconds ?? 8,
          replyGapSec: config.replyGapSec ?? 6,
        };
      }

      const reloadState = useCallback(async () => {
        try {
          const data = await getJson('/state');
          if (!alive.current) return;
          setState(data);
          setError('');
        } catch (cause) {
          if (!alive.current) return;
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      }, []);

      const reloadSetup = useCallback(async () => {
        try {
          const data = await getJson('/setup');
          if (!alive.current) return;
          setSetup(data);
          setDraft((prev) => ({ ...draftFromConfig(data.config), ...prev }));
          // 回传宿主页面 origin：后端桥接桌宠走同源，端口跟随宿主不写死。
          postAction('pet-origin', { origin: window.location.origin }).catch(() => {});
        } catch {
          /* 体检失败不打断主流程 */
        }
      }, []);

      const flash = useCallback((message, type = 'success') => {
        setNotice({ type, msg: message });
        setTimeout(() => { if (alive.current) setNotice(null); }, 3200);
      }, []);

      const stopQrPolling = useCallback(() => {
        if (qrTimer.current) { clearInterval(qrTimer.current); qrTimer.current = null; }
      }, []);

      const config = setup?.config ?? state?.config ?? {};

      const loadRoomInfo = useCallback(async () => {
        if (!config.roomId) { setRoomInfo(null); return; }
        try {
          const data = await getJson('/room');
          if (alive.current) setRoomInfo(data);
        } catch { /* 拉不到不打断 */ }
      }, [config.roomId]);

      const pollQr = useCallback(async (key) => {
        try {
          const data = await getJson(`/bili/qrcode/status?qrcode_key=${encodeURIComponent(key)}`);
          if (!alive.current) return;
          if (data.status === 'success') {
            stopQrPolling();
            setQr((prev) => ({ ...prev, status: 'success', message: data.message || t('qrSuccess') }));
            reloadSetup();
            reloadState();
            loadRoomInfo();
            flash(t('qrSuccess'), 'success');
          } else if (data.status === 'expired' || data.status === 'error') {
            stopQrPolling();
            setQr((prev) => ({ ...prev, status: data.status, message: data.message || '' }));
          } else {
            setQr((prev) => ({ ...prev, message: data.message || '' }));
          }
        } catch { /* 单次轮询失败，下一轮再试 */ }
      }, [reloadSetup, reloadState, loadRoomInfo, stopQrPolling, flash, t]);

      const loadQr = useCallback(async () => {
        stopQrPolling();
        setQr((prev) => ({ ...prev, status: 'loading', message: '' }));
        try {
          const data = await getJson('/bili/qrcode');
          if (!alive.current) return;
          setQr({ qrcodeKey: data.qrcode_key, url: data.url, status: 'waiting', message: t('qrWaiting') });
          stopQrPolling();
          qrTimer.current = setInterval(() => pollQr(data.qrcode_key), 2500);
        } catch (cause) {
          if (alive.current) setQr({ qrcodeKey: '', url: '', status: 'error', message: cause instanceof Error ? cause.message : String(cause) });
        }
      }, [pollQr, stopQrPolling, t]);

      useEffect(() => () => { stopQrPolling(); }, [stopQrPolling]);

      useEffect(() => { loadRoomInfo(); }, [loadRoomInfo]);

      useEffect(() => {
        if (tab !== 'setup') { stopQrPolling(); return; }
        if (config.hasCredentialFile) return;
        if (qr.status === 'idle' || qr.status === 'error' || qr.status === 'expired') loadQr();
      }, [tab, config.hasCredentialFile, qr.status, loadQr, stopQrPolling]);

      useEffect(() => {
        reloadState();
        reloadSetup();
        const timer = setInterval(() => {
          if (document.visibilityState === 'visible') reloadState();
        }, 6000);
        return () => clearInterval(timer);
      }, [reloadState, reloadSetup]);

      // 人设 / 日记文档回读
      useEffect(() => {
        if (tab !== 'consciousness' && tab !== 'diary') return;
        let cancelled = false;
        setDoc((prev) => ({ ...prev, kind: tab, loading: true, error: '' }));
        getJson(`/doc?kind=${tab}&chars=60000`)
          .then((data) => { if (!cancelled) setDoc({ kind: tab, text: data.text || '', loading: false, error: '' }); })
          .catch((cause) => { if (!cancelled) setDoc({ kind: tab, text: '', loading: false, error: cause instanceof Error ? cause.message : String(cause) }); });
        return () => { cancelled = true; };
      }, [tab, docTick]);

      const run = useCallback(async (name, action, payload) => {
        setBusy(name);
        try {
          const result = await postAction(action, payload);
          if (result?.state) setState(result.state);
          return result;
        } catch (cause) {
          flash(`${t('actionFailed')}：${cause instanceof Error ? cause.message : String(cause)}`, 'error');
          return null;
        } finally {
          setBusy('');
        }
      }, [flash, t]);

      const saveSection = useCallback(async (fields, sectionKey) => {
        setBusy(`save-${sectionKey}`);
        try {
          const result = await postConfig(fields);
          if (alive.current) {
            setSetup(result);
            setState((prev) => (prev ? { ...prev, config: result.config } : prev));
            setDraft((prev) => ({ ...prev, ...draftFromConfig(result.config) }));
          }
          flash(t('saved'));
        } catch (cause) {
          flash(cause instanceof Error ? cause.message : String(cause), 'error');
        } finally {
          setBusy('');
        }
      }, [flash, t]);

      const onSay = useCallback(async () => {
        const text = (draft.sayText ?? '').trim();
        if (!text) return;
        const result = await run('say', 'say', { text });
        if (result?.voice?.ok) {
          setDraft((prev) => ({ ...prev, sayText: '' }));
          flash(t('said'));
        } else if (result?.voice) {
          flash(`${t('sayFailed')}：${result.voice.error}`, 'error');
        }
      }, [draft.sayText, flash, run, t]);

      // 流水自动滚到底
      useEffect(() => {
        const feed = feedRef.current;
        if (feed) feed.scrollTop = feed.scrollHeight;
      }, [state?.recent, tab]);

      const session = state?.session ?? null;
      const diagnose = setup?.diagnose ?? null;
      const candidates = state?.candidates ?? [];
      const pending = state?.pendingCount ?? 0;
      const events = state?.recent ?? [];
      const voice = state?.voice ?? {};
      const avatar = state?.avatar ?? null;
      const watch = state?.watch ?? null;
      const danmaku = state?.danmaku ?? {};
      const pet = state?.pet ?? null;
      const pyResolved = state?.pythonResolved ?? null;
      const PY_SOURCE = { system: '系统 Python', venv: '内置 .venv', config: '手动配置', none: '未检测到' };

      const blockingFailed = diagnose?.summary?.blockingFailed ?? 0;
      const canStart = !session && blockingFailed === 0;

      const pendingCands = candidates.filter((item) => item.status === 'pending')
        .slice().sort((a, b) => (b.importance ?? 0.6) - (a.importance ?? 0.6));
      const doneCands = candidates.filter((item) => item.status !== 'pending');

      /* ── 表单字段控件 ── */
      const setField = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));

      const textField = (key, label, placeholder, type = 'text', readOnly = false) => h('label', { key, className: 'wl-field' }, [
        h('span', { key: 'l', className: 'wl-field-label' }, label),
        h('input', {
          key: 'i', type, className: 'wl-input', value: draft[key] ?? '',
          placeholder, readOnly, onChange: (e) => setField(key, e.target.value),
        }),
      ]);

      const pathField = (key, label, placeholder, mode) => {
        const picking = busy === `pick-${key}`;
        async function onBrowse() {
          setBusy(`pick-${key}`);
          try {
            const result = await postAction('pick-path', { mode, title: label });
            if (result?.picked?.path) setField(key, result.picked.path);
          } catch (cause) {
            flash(`${t('pickFailed')}：${cause instanceof Error ? cause.message : String(cause)}`, 'error');
          } finally {
            setBusy('');
          }
        }
        return h('label', { key, className: 'wl-field wl-path' }, [
          h('span', { key: 'l', className: 'wl-field-label' }, label),
          h('span', { key: 'row', className: 'wl-path-row' }, [
            h('input', {
              key: 'i', type: 'text', className: 'wl-input', value: draft[key] ?? '',
              placeholder, readOnly: true, onChange: (e) => setField(key, e.target.value),
            }),
            h('button', { key: 'b', type: 'button', className: 'wl-btn sm', disabled: picking, onClick: onBrowse }, picking ? '…' : t('browse')),
          ]),
        ]);
      };

      const selectField = (key, label, options) => h('label', { key, className: 'wl-field' }, [
        h('span', { key: 'l', className: 'wl-field-label' }, label),
        h('select', {
          key: 'i', className: 'wl-input', value: draft[key] ?? '',
          onChange: (e) => setField(key, e.target.value),
        }, options.map(([value, labelText]) => h('option', { key: value, value }, labelText))),
      ]);

      const checkField = (key, label) => h('label', { key, className: 'wl-field wl-check' }, [
        h('input', {
          key: 'i', type: 'checkbox', checked: draft[key] === true,
          onChange: (e) => setField(key, e.target.checked),
        }),
        h('span', { key: 'l' }, label),
      ]);

      /* ── 配置卡片 ── */
      const sectionCard = (id, title, desc, children, saveFields, sectionKey) => h('section', { key: id, id, className: 'wl-card' }, [
        h('div', { key: 'head', className: 'wl-card-head' }, [
          h('div', { key: 'titles' }, [
            h('h3', { key: 't', className: 'wl-card-title' }, title),
            desc ? h('p', { key: 'd', className: 'wl-card-desc' }, desc) : null,
          ]),
          saveFields ? h('button', {
            key: 'save', type: 'button', className: 'wl-btn primary sm',
            disabled: busy === `save-${sectionKey}`,
            onClick: () => saveSection(saveFields, sectionKey),
          }, busy === `save-${sectionKey}` ? '…' : t('save')) : null,
        ]),
        h('div', { key: 'body', className: 'wl-card-body' }, children),
      ]);

      const renderCredQr = () => {
        if (config.hasCredentialFile) {
          return h('div', { key: 'cred', className: 'wl-qr-row' }, [
            h('button', { key: 're', type: 'button', className: 'wl-btn sm', onClick: loadQr }, t('qrReauth')),
          ]);
        }
        if (qr.status === 'loading') {
          return h('div', { key: 'cred', className: 'wl-qr-status' }, t('qrLoading'));
        }
        if (qr.status === 'waiting' && qr.url) {
          return h('div', { key: 'cred', className: 'wl-qr' }, [
            h('div', { key: 'box', className: 'wl-qr-box', dangerouslySetInnerHTML: { __html: renderQrSvg(qr.url, 180) } }),
            h('div', { key: 'msg', className: 'wl-qr-msg' }, qr.message || t('qrWaiting')),
            h('div', { key: 'tip', className: 'wl-muted' }, t('qrScanTip')),
            h('button', { key: 'rl', type: 'button', className: 'wl-btn sm', onClick: loadQr }, t('qrReload')),
          ]);
        }
        return h('div', { key: 'cred', className: 'wl-qr' }, [
          h('div', { key: 'msg', className: 'wl-qr-msg wl-qr-msg-warn' }, qr.message || t('qrExpired')),
          h('button', { key: 're', type: 'button', className: 'wl-btn sm', onClick: loadQr }, t('qrRetry')),
        ]);
      };

      /* ── 顶栏 ── */
      const topbar = h('div', { className: 'wl-topbar' }, [
        h('div', { key: 'brand', className: 'wl-brand' }, [
          h(WhaleIcon, { key: 'icon', size: 22, active: Boolean(session) }),
          h('div', { key: 'titles' }, [
            h('h1', { key: 'h', className: 'wl-title' }, t('title')),
            h('p', { key: 's', className: 'wl-sub' }, fill(t('subtitle'), {
              room: config.roomName || config.roomId || '—',
              voice: config.voice || '—',
            })),
          ]),
        ]),
        h('div', { key: 'actions', className: 'wl-actions' }, [
          h('button', {
            key: 'session', type: 'button',
            className: `wl-btn ${session ? 'danger' : 'primary'}`,
            disabled: busy !== '' || (!session && !canStart),
            title: !session && !canStart ? t('missingBlocking') : '',
            onClick: () => run('session', session ? 'close' : 'open'),
          }, [
            h(IconGlyph, { key: 'ic', name: session ? 'stop' : 'play', size: 14 }),
            h('span', { key: 'tx' }, session ? t('close') : t('open')),
          ]),
          h('button', {
            key: 'stop', type: 'button', className: 'wl-btn',
            disabled: busy !== '' || !voice.speaking, title: t('stop'),
            onClick: () => run('stop', 'stop'),
          }, [h(IconGlyph, { key: 'ic', name: 'stop', size: 14 }), h('span', { key: 'tx' }, t('stop'))]),
          h('button', {
            key: 'avatar', type: 'button', className: 'wl-btn',
            disabled: busy !== '' || Boolean(avatar?.up), title: t('avatar'),
            onClick: () => run('avatar', 'avatar', { step: 'open' }),
          }, [h(IconGlyph, { key: 'ic', name: 'avatar', size: 14 }), h('span', { key: 'tx' }, avatar?.up ? t('avatarOn') : t('avatar'))]),
          h('button', {
            key: 'refresh', type: 'button', className: 'wl-btn icon-only',
            disabled: busy !== '', title: t('refresh'),
            onClick: () => { reloadState(); reloadSetup(); },
          }, h(IconGlyph, { name: 'refresh', size: 15 })),
        ]),
      ]);

      /* ── 概览 ── */
      const statCards = [
        ['says', t('statSays'), session?.says ?? 0],
        ['danmaku', t('statDanmaku'), session?.danmaku ?? 0],
        ['notes', t('statNotes'), session?.notes ?? 0],
      ].map(([key, label, value]) => h('div', { key, className: 'wl-stat' }, [
        h('div', { key: 'v', className: 'wl-stat-value' }, value),
        h('div', { key: 'l', className: 'wl-stat-label' }, label),
      ]));

      const chips = [];
      if (pending > 0) chips.push(h('span', { key: 'pending', className: 'wl-chip' }, fill(t('chipPending'), { n: pending })));
      if (avatar?.up) chips.push(h('span', { key: 'avatar', className: 'wl-chip on' }, t('chipAvatar')));
      if (voice.speaking) chips.push(h('span', { key: 'voice', className: 'wl-chip on' }, `♪ ${t('chipSpeaking')}`));
      if (watch?.running) chips.push(h('span', { key: 'watch', className: 'wl-chip on' }, t('chipWatching')));
      if (danmaku.lastError) chips.push(h('span', { key: 'derr', className: 'wl-chip warn' }, t('chipDanmakuErr')));
      if (pet?.enabled && pet.lastError) chips.push(h('span', { key: 'pet', className: 'wl-chip warn' }, t('chipPetErr')));

      const overview = session ? h('div', { className: 'wl-overview' }, [
        h('div', { key: 'status', className: 'wl-status live' }, [
          h('span', { key: 'dot', className: 'wl-dot' }),
          h('div', { key: 'txt' }, [
            h('div', { key: 'st', className: 'wl-status-title' }, t('stateLive')),
            h('div', { key: 'meta', className: 'wl-status-meta' }, `${fill(t('since'), { time: fmtTime(session.startedAt) })} · ${fmtDuration(session.startedAt)}`),
          ]),
        ]),
        h('div', { key: 'stats', className: 'wl-stats' }, statCards),
        chips.length ? h('div', { key: 'chips', className: 'wl-chips' }, chips) : null,
      ]) : null;

      /* ── 页签 ── */
      const tabs = session ? [
        ['live', t('tabLive'), 'chat', 0],
        ['prepare', t('tabPrepare'), 'gear', 0],
        ['candidates', t('tabCandidates'), 'inbox', pending],
        ['consciousness', t('tabConsciousness'), 'heart', 0],
        ['diary', t('tabDiary'), 'book', 0],
        ['setup', t('tabSetup'), 'gear', 0],
      ] : [
        ['setup', t('setupTitle'), 'gear', 0],
      ];

      const tabRow = h('div', { key: 'tabs', className: 'wl-tabs', role: 'tablist' }, tabs.map(([key, label, icon, badge]) => h('button', {
        key, type: 'button', role: 'tab', 'aria-selected': tab === key,
        className: `wl-tab${tab === key ? ' on' : ''}`, onClick: () => setTab(key),
      }, [
        h(IconGlyph, { key: 'ic', name: icon, size: 14 }),
        h('span', { key: 'tx' }, label),
        badge > 0 ? h('span', { key: 'b', className: 'wl-tab-badge' }, badge) : null,
      ])));

      /* ── 配置向导页 ── */
      const setupBody = h('div', { className: 'wl-setup' }, [
        h('p', { key: 'desc', className: 'wl-hint' }, t('setupDesc')),

        sectionCard('card-room', t('sectionRoom'), '', [
          h('div', { key: 'row', className: 'wl-fields' }, [
            textField('roomId', t('fieldRoomId'), '例如 1234567', 'number', true),
            textField('roomName', t('fieldRoomName'), '直播标题（可选）', '', true),
          ]),
          roomInfo ? h('div', { key: 'info', className: 'wl-room-info' }, [
            h('div', { key: 'title', className: 'wl-room-info-title' }, roomInfo.title || '（无标题）'),
            h('div', { key: 'meta', className: 'wl-muted' }, [
              `${t('roomOwner')} ${roomInfo.owner ?? '—'}`,
              `${t('roomOnline')} ${roomInfo.online ?? 0}`,
              roomInfo.area || '—',
              roomInfo.liveStatus ? t('roomLive') : t('roomOffline'),
            ].join(' · ')),
          ]) : null,
        ], { roomId: draft.roomId, roomName: draft.roomName }, 'room'),

        sectionCard('card-cred', t('sectionCred'), t('credHint'), [
          config.hasCredentialFile
            ? h('div', { key: 'state', className: 'wl-cred-state ok' }, t('credSaved'))
            : qr.status === 'success'
              ? h('div', { key: 'state', className: 'wl-cred-state ok' }, t('qrSuccess'))
              : null,
          renderCredQr(),
        ], null, 'cred'),

        sectionCard('card-voice', t('sectionVoice'), t('pipHint'), [
          h('div', { key: 'row', className: 'wl-fields' }, [
            selectField('ttsBackend', t('fieldTtsBackend'), [['edge', t('ttsEdge')], ['command', t('ttsCommand')]]),
            h('label', { key: 'voice', className: 'wl-field' }, [
              h('span', { key: 'l', className: 'wl-field-label' }, t('fieldVoice')),
              h('input', {
                key: 'i', className: 'wl-input', list: 'wl-voice-presets',
                value: draft.voice ?? '', placeholder: 'zh-CN-XiaoyiNeural',
                onChange: (e) => setField('voice', e.target.value),
              }),
              h('datalist', { key: 'dl', id: 'wl-voice-presets' }, VOICE_PRESETS.map((v) => h('option', { key: v, value: v }))),
            ]),
            textField('rate', t('fieldRate'), '+8%'),
            textField('pitch', t('fieldPitch'), '+4Hz'),
          ]),
          draft.ttsBackend === 'command' ? h('div', { key: 'cmd', className: 'wl-fields' }, [
            textField('ttsCommand', t('fieldTtsCommand'), '可选：留空自动用内置脚本与已探测 Python'),
            selectField('ttsOutFormat', t('fieldTtsOutFormat'), [['auto', 'auto'], ['mp3', 'mp3'], ['wav', 'wav']]),
            textField('ttsModel', t('fieldTtsModel'), '模型本地目录或 ModelScope/HF 仓库 id'),
            textField('ttsLanguage', t('fieldTtsLanguage'), 'Chinese'),
            textField('ttsServerUrl', t('fieldTtsServerUrl'), 'http://127.0.0.1:8799'),
            textField('ttsServerPy', t('fieldTtsServerPy'), '装了 qwen-tts 依赖的 venv python.exe（用于自动拉起常驻服务）'),
            h('label', { key: 'args', className: 'wl-field' }, [
              h('span', { key: 'l', className: 'wl-field-label' }, t('fieldTtsArgs')),
              h('input', {
                key: 'i', className: 'wl-input', value: draft.ttsArgs ?? '',
                placeholder: '<脚本> --model {model} --speaker {voice} --language {language} --out {out} --text {text}',
                onChange: (e) => setField('ttsArgs', e.target.value),
              }),
              h('span', { key: 'hint', className: 'wl-muted' }, t('ttsArgsHint')),
            ]),
            textField('ttsInstruct', t('fieldTtsInstruct'), '可选：音色/情绪风格描述（仅 1.7B 模型支持）'),
            checkField('ttsStdin', t('fieldTtsStdin')),
          ]) : h('label', { key: 'py', className: 'wl-field' }, [
            h('span', { key: 'l', className: 'wl-field-label' }, t('fieldPython')),
            h('input', {
              key: 'i', className: 'wl-input', value: draft.pythonPath ?? '',
              placeholder: 'python.exe 完整路径', onChange: (e) => setField('pythonPath', e.target.value),
            }),
            pyResolved?.path ? h('span', { key: 'auto', className: 'wl-muted' }, `${t('pythonAuto')}：${pyResolved.path}（${PY_SOURCE[pyResolved.source] || pyResolved.source}）`) : null,
          ]),
        ], {
          ttsBackend: draft.ttsBackend, voice: draft.voice, rate: draft.rate, pitch: draft.pitch,
          pythonPath: draft.pythonPath, ttsCommand: draft.ttsCommand, ttsArgs: draft.ttsArgs,
          ttsStdin: draft.ttsStdin, ttsOutFormat: draft.ttsOutFormat,
          ttsModel: draft.ttsModel, ttsLanguage: draft.ttsLanguage, ttsInstruct: draft.ttsInstruct,
          ttsServerUrl: draft.ttsServerUrl, ttsServerPy: draft.ttsServerPy,
        }, 'voice'),

        sectionCard('card-gear', t('sectionGear'), '', [
          h('div', { key: 'row', className: 'wl-fields' }, [
            pathField('vtubeDir', t('fieldVtubeDir'), '嘴型驱动脚本目录', 'dir'),
            pathField('vtsPath', t('fieldVtsPath'), 'VTube Studio 程序路径', 'file'),
            pathField('obsPath', t('fieldObsPath'), 'obs64.exe 路径', 'file'),
            pathField('livehimePath', t('fieldLivehimePath'), 'livehime.exe 路径', 'file'),
          ]),
          h('div', { key: 'actions', className: 'wl-actions' }, [
            h('button', {
              key: 'stage', type: 'button', className: 'wl-btn',
              disabled: busy === 'stage',
              onClick: async () => {
                const result = await run('stage', 'stage');
                if (result) { flash(t('stageDone')); reloadSetup(); }
              },
            }, busy === 'stage' ? '…' : t('stageBtn')),
          ]),
        ], {
          vtubeDir: draft.vtubeDir, vtsPath: draft.vtsPath,
          obsPath: draft.obsPath, livehimePath: draft.livehimePath,
        }, 'gear'),

        sectionCard('card-link', t('sectionLink'), t('linkHint'), [
          h('div', { key: 'row', className: 'wl-fields' }, [
            checkField('petBridgeEnabled', t('fieldPetEnabled')),
            draft.petBridgeEnabled ? textField('petId', t('fieldPetId'), 'main') : null,
            draft.petBridgeEnabled ? textField('petBridgeUrl', t('fieldPetUrl'), t('fieldPetUrlHint')) : null,
            checkField('filterSelf', t('fieldFilterSelf')),
            textField('dedupeSeconds', t('fieldDedupe'), '8', 'number'),
            textField('replyGapSec', t('fieldReplyGap'), '6', 'number'),
          ]),
        ], {
          petBridgeEnabled: draft.petBridgeEnabled, petBridgeUrl: draft.petBridgeUrl, petId: draft.petId,
          filterSelf: draft.filterSelf, dedupeSeconds: draft.dedupeSeconds, replyGapSec: draft.replyGapSec,
        }, 'link'),

        sectionCard('card-persona', t('sectionPersona'), '', [
          h('label', { key: 'p', className: 'wl-field' }, [
            h('span', { key: 'l', className: 'wl-field-label' }, t('fieldPersona')),
            h('textarea', {
              key: 'ta', className: 'wl-input wl-textarea', rows: 4,
              placeholder: '名字、称呼、说话方式、边界……',
              value: draft.persona ?? '',
              onChange: (e) => setField('persona', e.target.value),
            }),
          ]),
        ], { persona: draft.persona }, 'persona'),
      ]);

      /* ── 各页内容 ── */
      let body = null;

      if (tab === 'setup') {
        body = setupBody;
      } else if (tab === 'live') {
        body = h('div', { className: 'wl-live' }, [
          h('div', { key: 'composer', className: 'wl-composer' }, [
            h('input', {
              key: 'input', className: 'wl-input', value: draft.sayText ?? '',
              placeholder: t('sayPlaceholder'),
              onChange: (e) => setField('sayText', e.target.value),
              onKeyDown: (e) => { if (e.key === 'Enter' && !e.nativeEvent?.isComposing) { e.preventDefault(); onSay(); } },
            }),
            h('button', { key: 'send', type: 'button', className: 'wl-btn primary', disabled: busy !== '' || !(draft.sayText ?? '').trim(), onClick: onSay }, busy === 'say' ? '…' : t('sayButton')),
          ]),
          h('p', { key: 'hint', className: 'wl-hint' }, t('sayHint')),
          h('div', { key: 'feed', ref: feedRef, className: 'wl-feed' }, events.length
            ? events.map((row, index) => h(EventRow, { key: `${row.ts}-${index}`, row, t }))
            : h('p', { key: 'none', className: 'wl-muted' }, t('noEvents'))),
        ]);
      } else if (tab === 'prepare') {
        body = h('div', { className: 'wl-prepare' }, [
          h('p', { key: 'hint', className: 'wl-hint' }, t('prepareHint')),
          h('div', { key: 'actions', className: 'wl-actions' }, [
            h('button', {
              key: 'stage', type: 'button', className: 'wl-btn primary', disabled: busy !== '',
              onClick: async () => { const r = await run('stage', 'stage'); if (r) { flash(t('stageDone')); reloadSetup(); } },
            }, t('stageBtn')),
            h('button', {
              key: 'watch', type: 'button', className: `wl-btn ${watch?.running ? 'active' : ''}`,
              disabled: busy !== '' || !session,
              onClick: () => run('watch', 'watch', { step: watch?.running ? 'stop' : 'start' }),
            }, watch?.running ? t('watchStop') : t('watchStart')),
            h('button', { key: 'diag', type: 'button', className: 'wl-btn', disabled: !diagnose, onClick: reloadSetup }, t('diagnoseBtn')),
          ]),
        ]);
      } else if (tab === 'candidates') {
        const renderCand = (row) => {
          const statusLabel = row.status === 'pending' ? t('candPending') : row.status === 'committed' ? t('candCommitted') : t('candRejected');
          const importance = Math.round((row.importance ?? 0.6) * 100);
          return h('div', { key: row.id, className: `wl-cand ${row.status}` }, [
            h('div', { key: 'head', className: 'wl-cand-head' }, [
              h('span', { key: 'k', className: `wl-badge ${row.status}` }, statusLabel),
              h('span', { key: 'meta', className: 'wl-cand-meta' }, `${row.kind || 'observation'} · ${fmtDay(row.createdAt)}`),
              h('span', { key: 'imp', className: 'wl-cand-imp' }, `${t('candImportance')} ${importance}%`),
            ]),
            h('div', { key: 'bar', className: 'wl-imp-bar' }, h('span', { style: { width: `${importance}%` } })),
            h('p', { key: 'text', className: 'wl-cand-text' }, row.text),
            row.reason ? h('p', { key: 'reason', className: 'wl-muted' }, `↳ ${row.reason}`) : null,
            row.status === 'pending' ? h('div', { key: 'actions', className: 'wl-actions' }, [
              h('button', { key: 'keep', type: 'button', className: 'wl-btn primary sm', disabled: busy !== '', onClick: () => run(`cand-${row.id}`, 'candidate', { id: row.id, decision: 'commit' }) }, t('candCommit')),
              h('button', { key: 'drop', type: 'button', className: 'wl-btn sm', disabled: busy !== '', onClick: () => run(`cand-${row.id}`, 'candidate', { id: row.id, decision: 'reject' }) }, t('candReject')),
            ]) : null,
          ]);
        };
        body = h('div', { className: 'wl-cands' }, [
          h('p', { key: 'note', className: 'wl-hint' }, t('candNote')),
          !candidates.length
            ? h('div', { key: 'empty', className: 'wl-empty' }, t('candEmpty'))
            : h('div', { key: 'list' }, [
                pendingCands.length ? h('div', { key: 'pg', className: 'wl-cand-group' }, [
                  h('div', { key: 'gh', className: 'wl-check-group-title' }, `${t('candPending')} · ${pendingCands.length}`),
                  pendingCands.map(renderCand),
                ]) : null,
                doneCands.length ? h('div', { key: 'dg', className: 'wl-cand-group' }, [
                  h('div', { key: 'gh', className: 'wl-check-group-title' }, `${t('candGroupDone')} · ${doneCands.length}`),
                  doneCands.map(renderCand),
                ]) : null,
              ]),
        ]);
      } else {
        const kind = tab;
        const current = doc.kind === kind ? doc : null;
        const meta = state?.docs?.[kind];
        body = h('div', { className: 'wl-docpage' }, [
          h('div', { key: 'bar', className: 'wl-toolbar' }, [
            h('span', { key: 'meta', className: 'wl-muted' }, meta ? fill(t('docChars'), { chars: meta.chars, time: fmtDay(meta.updatedAt) }) : ''),
            h('button', { key: 'reload', type: 'button', className: 'wl-btn sm', onClick: () => setDocTick((v) => v + 1) }, t('refresh')),
          ]),
          !current || current.loading
            ? h('p', { key: 'loading', className: 'wl-muted' }, t('loading'))
            : current.error
              ? h('div', { key: 'err', className: 'wl-error' }, [
                  h('span', {}, `${t('failed')}：${current.error}`),
                  h('button', { key: 'retry', type: 'button', className: 'wl-btn sm', onClick: () => setDocTick((v) => v + 1) }, t('retry')),
                ])
              : h('pre', { key: 'doc', className: 'wl-doc' }, current.text || t('emptyDoc')),
        ]);
      }

      return h('div', { className: 'wl-root' }, [
        notice ? h('div', { key: 'notice', className: `wl-notice ${notice.type}` }, [
          h('span', { key: 'msg' }, notice.msg),
          h('button', { key: 'x', type: 'button', className: 'wl-notice-x', 'aria-label': '关闭', onClick: () => setNotice(null) }, '×'),
        ]) : null,
        topbar,
        overview,
        error ? h('div', { key: 'err', className: 'wl-error' }, `${t('failed')}：${error}`) : null,
        session ? tabRow : null,
        h('div', { key: 'body', className: 'wl-body', role: 'tabpanel' }, body),
        h('p', { key: 'foot', className: 'wl-foot' }, t('hint')),
      ]);
    }

    /* ── 样式 ─────────────────────────────────────────────── */

    const CSS = `/* ── 蓝紫科技玻璃主题 ─────────────────────────────── */
.wl-root{
  --wl-bg-1:rgba(28,35,72,.55);
  --wl-bg-2:rgba(44,54,102,.42);
  --wl-line:rgba(139,160,255,.16);
  --wl-line-2:rgba(139,160,255,.32);
  --wl-text:#e9edff;
  --wl-text-2:#a3b0e0;
  --wl-text-3:#8695c8;
  --wl-brand:#6d8bff;
  --wl-brand-2:#a06bff;
  --wl-cyan:#38d6f0;
  --wl-grad:linear-gradient(135deg,#5b8cff 0%,#8b5cf6 55%,#c084fc 100%);
  --wl-glow:0 0 18px rgba(109,139,255,.35);
  --wl-danger:#ff5d7a;
  --wl-success:#34d399;
  --wl-warn:#fbbf5c;
  height:100%;overflow:auto;box-sizing:border-box;padding:20px 24px 40px;color:var(--wl-text);max-width:1100px;margin:0 auto;width:100%;
  background:
    radial-gradient(1200px 600px at 110% -10%,rgba(139,92,246,.22),transparent 60%),
    radial-gradient(900px 500px at -10% 20%,rgba(56,189,248,.16),transparent 55%),
    radial-gradient(800px 600px at 50% 120%,rgba(91,140,255,.18),transparent 60%),
    linear-gradient(160deg,#0b1028 0%,#0d1230 50%,#0a0e24 100%);
  background-attachment:fixed;
  font:13px/1.55 "Segoe UI","Microsoft YaHei",system-ui,sans-serif;
  display:flex;flex-direction:column;gap:16px;position:relative;
}
.wl-root::-webkit-scrollbar{width:9px;height:9px}
.wl-root::-webkit-scrollbar-thumb{background:rgba(139,160,255,.28);border-radius:999px;border:2px solid transparent;background-clip:padding-box}
.wl-root::-webkit-scrollbar-thumb:hover{background:rgba(139,160,255,.45);background-clip:padding-box}
.wl-root::-webkit-scrollbar-track{background:transparent}

.wl-topbar{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.wl-brand{display:flex;align-items:center;gap:10px;min-width:0}
.wl-title{margin:0;font-size:17px;font-weight:650;letter-spacing:.3px;background:var(--wl-grad);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 12px rgba(139,92,246,.35))}
.wl-sub{margin:2px 0 0;color:var(--wl-text-2);font-size:11px}
.wl-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}

/* ── 按钮：水晶玻璃 + 渐变 + 扫光 ── */
.wl-btn{position:relative;overflow:hidden;appearance:none;border:1px solid var(--wl-line-2);background:var(--wl-bg-2);backdrop-filter:blur(10px);color:var(--wl-text);border-radius:10px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer;line-height:1.5;display:inline-flex;align-items:center;gap:6px;transition:border-color .18s,color .18s,background .18s,box-shadow .18s,transform .12s}
.wl-btn::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(120deg,transparent 30%,rgba(255,255,255,.2) 50%,transparent 70%);transform:translateX(-130%);transition:transform .55s ease}
.wl-btn:hover:not(:disabled){border-color:var(--wl-brand);color:var(--wl-text);box-shadow:0 0 14px rgba(109,139,255,.25)}
.wl-btn:hover:not(:disabled)::after{transform:translateX(130%)}
.wl-btn:active:not(:disabled){transform:translateY(1px)}
.wl-btn.primary{background:var(--wl-grad);border-color:transparent;color:#fff;font-weight:600;box-shadow:var(--wl-glow),inset 0 1px 0 rgba(255,255,255,.2)}
.wl-btn.primary:hover:not(:disabled){filter:brightness(1.1);color:#fff;box-shadow:0 0 22px rgba(139,92,246,.45),inset 0 1px 0 rgba(255,255,255,.2)}
.wl-btn.danger{background:linear-gradient(135deg,#ff5d7a,#e0355f);border-color:transparent;color:#fff;box-shadow:0 0 16px rgba(255,93,122,.32),inset 0 1px 0 rgba(255,255,255,.18)}
.wl-btn.danger:hover:not(:disabled){filter:brightness(1.07);color:#fff}
.wl-btn.active{border-color:var(--wl-brand);color:var(--wl-text);background:color-mix(in srgb,var(--wl-brand) 16%,transparent);box-shadow:inset 0 0 12px rgba(109,139,255,.18)}
.wl-btn.sm{padding:4px 10px;font-size:11px;border-radius:8px}
.wl-btn.icon-only{padding:6px 8px}
.wl-btn:disabled{opacity:.42;cursor:not-allowed}
.wl-btn:focus-visible,.wl-tab:focus-visible,.wl-input:focus-visible{outline:2px solid var(--wl-brand);outline-offset:2px}

/* ── 概览面板 ── */
.wl-overview{display:flex;align-items:stretch;gap:12px;flex-wrap:wrap;padding:14px 16px;border:1px solid var(--wl-line);background:var(--wl-bg-1);backdrop-filter:blur(14px);border-radius:16px;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 10px 30px rgba(3,6,20,.35)}
.wl-status{display:flex;align-items:center;gap:10px;padding-right:14px;border-right:1px solid var(--wl-line)}
.wl-dot{width:10px;height:10px;border-radius:999px;background:var(--wl-text-3);flex:none}
.wl-status.live .wl-dot{background:var(--wl-cyan);box-shadow:0 0 10px var(--wl-cyan);animation:wl-pulse 1.8s ease-in-out infinite}
.wl-status-title{font-size:13px;font-weight:600}
.wl-status-meta{font-size:11px;color:var(--wl-text-2);margin-top:1px}
.wl-stats{display:flex;gap:10px}
.wl-stat{min-width:64px;padding:6px 12px;border-radius:10px;background:var(--wl-bg-2);border:1px solid var(--wl-line);display:flex;flex-direction:column;align-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}
.wl-stat-value{font-size:18px;font-weight:650;font-variant-numeric:tabular-nums}
.wl-stat-label{font-size:10px;color:var(--wl-text-2)}
.wl-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}
.wl-chip{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--wl-line-2);background:var(--wl-bg-2);border-radius:999px;padding:2px 9px;font-size:11px;color:var(--wl-text-2)}
.wl-chip.on{color:#c9d6ff;border-color:var(--wl-brand);background:color-mix(in srgb,var(--wl-brand) 16%,transparent);box-shadow:0 0 12px rgba(109,139,255,.22)}
.wl-chip.warn{color:var(--wl-warn);border-color:color-mix(in srgb,var(--wl-warn) 50%,transparent)}

/* ── 标签页：玻璃分段控件 ── */
.wl-tabs{display:flex;gap:4px;border-bottom:1px solid var(--wl-line);overflow-x:auto;background:color-mix(in srgb,var(--wl-bg-1) 70%,transparent);border:1px solid var(--wl-line);border-radius:14px;padding:4px;backdrop-filter:blur(10px)}
.wl-tab{appearance:none;border:0;background:transparent;color:var(--wl-text-2);padding:8px 12px;border-bottom:0;border-radius:10px;font:inherit;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;transition:color .15s,background .15s,box-shadow .15s}
.wl-tab.on{color:#fff;background:var(--wl-grad);font-weight:600;box-shadow:var(--wl-glow),inset 0 1px 0 rgba(255,255,255,.18)}
.wl-tab-badge{min-width:17px;height:17px;padding:0 5px;border-radius:999px;background:var(--wl-grad);color:#fff;font-size:10px;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 10px rgba(139,92,246,.4)}
.wl-body{min-height:180px;display:flex;flex-direction:column;gap:12px}

/* ── 卡片与表单 ── */
.wl-setup{display:flex;flex-direction:column;gap:14px}
.wl-card{border:1px solid var(--wl-line);background:var(--wl-bg-1);backdrop-filter:blur(14px);border-radius:16px;padding:16px 18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 10px 30px rgba(3,6,20,.32)}
.wl-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px}
.wl-card-title{margin:0;font-size:14px;font-weight:600;color:var(--wl-text);letter-spacing:.2px}
.wl-card-desc{margin:3px 0 0;color:var(--wl-text-2);font-size:11px;line-height:1.5}
.wl-card-body{display:flex;flex-direction:column;gap:12px}
.wl-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
.wl-field{display:flex;flex-direction:column;gap:5px}
.wl-field.wl-check{flex-direction:row;align-items:center;gap:8px}
.wl-field.wl-check input{width:auto;accent-color:var(--wl-brand)}
.wl-field-label{font-size:11px;color:var(--wl-text-2);font-weight:500}
.wl-input{box-sizing:border-box;border:1px solid var(--wl-line);background:rgba(13,18,44,.6);color:var(--wl-text);border-radius:10px;padding:10px 11px;font:inherit;font-size:13px;width:100%;transition:border-color .15s,box-shadow .15s;color-scheme:dark}
.wl-input::placeholder{color:var(--wl-text-3)}
.wl-input:hover:not(:disabled):not([readonly]){border-color:var(--wl-line-2)}
.wl-path-row{display:flex;gap:8px;align-items:center}
.wl-path-row .wl-input{flex:1;min-width:0}
.wl-path-row .wl-btn{flex:none}
.wl-input:focus{border-color:var(--wl-brand);box-shadow:0 0 0 3px rgba(109,139,255,.18),0 0 14px rgba(109,139,255,.22);outline:none}
.wl-input[readonly]{background:rgba(9,13,32,.5);color:var(--wl-text-2);cursor:default}
.wl-textarea{resize:vertical;font-family:inherit;line-height:1.6}
.wl-cred-state{font-size:12px;border-radius:9px;padding:7px 10px;border:1px solid transparent}
.wl-room-info{margin-top:10px;display:flex;flex-direction:column;gap:4px;padding:9px 11px;border:1px solid var(--wl-line);border-radius:10px;background:rgba(13,18,44,.4)}
.wl-room-info-title{font-size:13px;color:var(--wl-text);font-weight:600}
.wl-room-info .wl-muted{font-size:11px;color:var(--wl-text-2)}
.wl-cred-state.ok{color:var(--wl-success);background:color-mix(in srgb,var(--wl-success) 12%,transparent)}
.wl-cred-state.warn{color:var(--wl-warn);background:color-mix(in srgb,var(--wl-warn) 12%,transparent)}

/* ── 扫码二维码区 ── */
.wl-qr{display:flex;flex-direction:column;align-items:center;gap:10px;padding:6px 0}
.wl-qr-row{display:flex;justify-content:flex-start}
.wl-qr-box{background:#fff;border-radius:14px;padding:12px;line-height:0;box-shadow:0 0 22px rgba(139,92,246,.3),inset 0 0 0 1px rgba(139,160,255,.2)}
.wl-qr-box svg{display:block}
.wl-qr-msg{font-size:12px;color:var(--wl-text)}
.wl-qr-msg-warn{color:var(--wl-warn)}
.wl-qr-status{font-size:12px;color:var(--wl-text-2);padding:14px 0;text-align:center}

.wl-summary{margin:2px 0;color:var(--wl-text-2);font-size:12px}
.wl-check-groups{display:flex;flex-direction:column;gap:14px}
.wl-check-group-title{font-size:11px;font-weight:600;color:var(--wl-text-2);margin-bottom:6px}
.wl-checks{display:flex;flex-direction:column;gap:6px}
.wl-check{display:grid;grid-template-columns:22px 1fr auto;gap:4px 10px;padding:9px 11px;border:1px solid var(--wl-line);border-radius:12px;background:var(--wl-bg-1);backdrop-filter:blur(10px);font-size:12px;align-items:center}
.wl-check-mark{font-weight:700;text-align:center;line-height:1.5}
.wl-check.ok .wl-check-mark{color:var(--wl-success)}
.wl-check.warn .wl-check-mark{color:var(--wl-warn)}
.wl-check.fail .wl-check-mark{color:var(--wl-danger)}
.wl-check-main{min-width:0}
.wl-check-label{font-weight:600;display:flex;align-items:center;gap:8px}
.wl-check-tag{font-size:10px;font-weight:500;border-radius:999px;padding:0 7px}
.wl-check-tag.req{color:var(--wl-danger);border:1px solid currentColor}
.wl-check-tag.opt{color:var(--wl-text-2);border:1px solid var(--wl-line-2)}
.wl-check-detail{color:var(--wl-text-2);word-break:break-word;font-size:11px;margin-top:1px}
.wl-check-hint{color:var(--wl-warn);font-size:11px;margin-top:2px}

/* ── 流水 ── */
.wl-live{display:flex;flex-direction:column;gap:8px}
.wl-composer{display:flex;gap:8px;align-items:center}
.wl-hint{margin:0;color:var(--wl-text-2);font-size:11px;line-height:1.5}
.wl-feed{display:flex;flex-direction:column;gap:8px;border:1px solid var(--wl-line);border-radius:14px;padding:10px;background:var(--wl-bg-1);backdrop-filter:blur(12px);max-height:52vh;overflow:auto}
.wl-msg{border-radius:10px;padding:9px 11px;background:var(--wl-bg-2);border:1px solid var(--wl-line)}
.wl-msg-head{display:flex;align-items:center;gap:8px;margin-bottom:3px}
.wl-msg-kind{font-size:10px;color:var(--wl-text-2);border:1px solid var(--wl-line-2);border-radius:999px;padding:0 7px}
.wl-msg-time{font-size:10px;color:var(--wl-text-3);font-variant-numeric:tabular-nums}
.wl-msg-body{min-width:0;word-break:break-word;font-size:13px;line-height:1.55}
.wl-msg-say{background:color-mix(in srgb,var(--wl-brand) 14%,transparent);border-color:color-mix(in srgb,var(--wl-brand) 30%,transparent)}
.wl-msg-say .wl-msg-kind{color:#c9d6ff;border-color:var(--wl-brand)}
.wl-msg-say .wl-msg-body{color:#dce6ff}
.wl-msg-note{background:color-mix(in srgb,var(--wl-warn) 12%,transparent);border-color:color-mix(in srgb,var(--wl-warn) 22%,transparent)}
.wl-msg-mood{background:color-mix(in srgb,#a78bfa 16%,transparent);border-color:color-mix(in srgb,#a78bfa 28%,transparent)}
.wl-sys{display:flex;align-items:center;gap:10px;color:var(--wl-text-3);font-size:11px}
.wl-sys::before,.wl-sys::after{content:"";height:1px;flex:1;background:var(--wl-line)}
.wl-sys-time{font-variant-numeric:tabular-nums}

.wl-prepare{display:flex;flex-direction:column;gap:10px}

/* ── 候选 ── */
.wl-cands{display:flex;flex-direction:column;gap:10px}
.wl-cand-group{display:flex;flex-direction:column;gap:8px}
.wl-cand{border:1px solid var(--wl-line);background:var(--wl-bg-1);backdrop-filter:blur(12px);border-radius:14px;padding:11px 13px;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}
.wl-cand.rejected{opacity:.62}
.wl-cand-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.wl-badge{font-size:10px;border-radius:999px;padding:1px 8px;border:1px solid var(--wl-line-2);color:var(--wl-text-2)}
.wl-badge.pending{color:var(--wl-warn);border-color:color-mix(in srgb,var(--wl-warn) 50%,transparent)}
.wl-badge.committed{color:var(--wl-success);border-color:color-mix(in srgb,var(--wl-success) 50%,transparent)}
.wl-badge.rejected{color:var(--wl-danger);border-color:color-mix(in srgb,var(--wl-danger) 50%,transparent)}
.wl-cand-meta{color:var(--wl-text-2);font-size:11px}
.wl-cand-imp{margin-left:auto;font-size:11px;color:var(--wl-text-2)}
.wl-imp-bar{height:4px;border-radius:999px;background:var(--wl-bg-2);margin:7px 0 4px;overflow:hidden}
.wl-imp-bar span{display:block;height:100%;border-radius:999px;background:var(--wl-grad);box-shadow:0 0 10px rgba(139,92,246,.5)}
.wl-cand-text{margin:6px 0 4px;font-size:13px;line-height:1.55;word-break:break-word}
.wl-cand .wl-actions{margin-top:8px}

.wl-docpage{display:flex;flex-direction:column;gap:8px}
.wl-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.wl-doc{margin:0;white-space:pre-wrap;word-break:break-word;background:rgba(13,18,44,.55);border:1px solid var(--wl-line);border-radius:14px;padding:14px 16px;font:12px/1.7 "Cascadia Code","Consolas","Microsoft YaHei",monospace;max-height:58vh;overflow:auto;color:var(--wl-text)}

.wl-empty{border:1px dashed var(--wl-line-2);border-radius:16px;padding:30px 22px;text-align:center;color:var(--wl-text-2);font-size:12px;line-height:1.6}
.wl-muted{color:var(--wl-text-2);font-size:11px;margin:4px 0}
.wl-error{border:1px solid color-mix(in srgb,var(--wl-danger) 50%,transparent);color:var(--wl-danger);border-radius:10px;padding:8px 11px;font-size:12px;word-break:break-word;display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:color-mix(in srgb,var(--wl-danger) 10%,transparent)}
.wl-foot{margin:6px 0 0;padding-top:10px;border-top:1px solid var(--wl-line);color:var(--wl-text-2);font-size:11px;line-height:1.6}
.wl-notice{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;border:1px solid var(--wl-line-2);background:var(--wl-bg-1);backdrop-filter:blur(14px);border-radius:12px;padding:8px 11px;font-size:12px;box-shadow:0 6px 22px rgba(3,6,20,.4);word-break:break-word}
.wl-notice.success{border-color:color-mix(in srgb,var(--wl-success) 40%,transparent);color:var(--wl-success)}
.wl-notice.error{border-color:var(--wl-danger);color:var(--wl-danger)}
.wl-notice.warn{border-color:color-mix(in srgb,var(--wl-warn) 40%,transparent);color:var(--wl-warn)}
.wl-notice-x{margin-left:auto;appearance:none;border:0;background:transparent;color:inherit;cursor:pointer;font-size:15px;line-height:1;padding:2px 4px;border-radius:6px}
.wl-notice-x:hover{background:rgba(127,127,127,.18)}

@keyframes wl-pulse{0%,100%{box-shadow:0 0 8px rgba(56,214,240,.7),0 0 0 4px rgba(56,214,240,.16)}50%{box-shadow:0 0 16px rgba(56,214,240,.9),0 0 0 6px rgba(56,214,240,.05)}}

@media (prefers-reduced-motion: reduce){.wl-btn,.wl-tab{transition:none}.wl-status.live .wl-dot{animation:none}}
`;

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const zh = ctx.locale.register(NS, 'zh', DICT.zh);
          const en = ctx.locale.register(NS, 'en', DICT.en);
          return () => { en(); zh(); };
        }, 'whale-live: locale');

        ctx.effect(() => {
          const style = document.createElement('style');
          style.id = 'dsh-whale-liver-style';
          style.textContent = CSS;
          document.head.appendChild(style);
          return () => style.remove();
        }, 'whale-live: style');

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'whale-live',
          order: 7,
          label: () => ctx.locale.bind(NS)('navLabel'),
        }, (owner) => h(WhaleIcon, { size: owner?.size ?? 18, active: owner?.active === true })));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'whale-live',
        }, () => h(Panel, { ctx })));
      },
    };
  },
});
