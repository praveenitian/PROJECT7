const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * Extract raw text from an uploaded PDF buffer using pdf-parse v2.
 * @param {string} filePath
 * @returns {Promise<string>}
 */
const extractFromPdf = async (filePath) => {
  const dataBuffer = await fs.promises.readFile(filePath);
  const parser = new PDFParse({ data: dataBuffer });
  try {
    const result = await parser.getText();
    return result?.text || '';
  } finally {
    await parser.destroy();
  }
};

/**
 * Extract raw text from a DOCX file using mammoth.
 * @param {string} filePath
 * @returns {Promise<string>}
 */
const extractFromDocx = async (filePath) => {
  const result = await mammoth.extractRawText({ path: filePath });
  return result?.value || '';
};

/**
 * Extract plain text from an uploaded resume file (PDF, DOCX, DOC, or TXT).
 *
 * @param {string} filePath - Absolute path to the Multer-uploaded file
 * @param {string} [originalName] - Original filename for extension detection
 * @returns {Promise<string>} Normalized plain text
 */
const extractTextFromFile = async (filePath, originalName = '') => {
  const ext = path.extname(originalName || filePath).toLowerCase();

  let rawText = '';
  if (ext === '.pdf') {
    rawText = await extractFromPdf(filePath);
  } else if (ext === '.docx' || ext === '.doc') {
    rawText = await extractFromDocx(filePath);
  } else if (ext === '.txt') {
    rawText = await fs.promises.readFile(filePath, 'utf-8');
  } else {
    const err = new Error(
      `Unsupported file format (${ext}). Supported formats: .pdf, .docx, .doc, .txt.`
    );
    err.statusCode = 400;
    throw err;
  }

  // Collapse excessive whitespace while preserving readable line breaks
  const normalizedText = rawText
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (normalizedText.length < 10) {
    const err = new Error(
      'Could not extract sufficient readable text from the uploaded resume. Please ensure the file is not an image-only scan or empty.'
    );
    err.statusCode = 400;
    throw err;
  }

  return normalizedText;
};

/**
 * Safely delete a temporary uploaded file from disk.
 * Ignores ENOENT if the file was already removed.
 *
 * @param {string} filePath
 * @returns {Promise<void>}
 */
const cleanupFile = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn(`[fileParserService] Failed to cleanup file ${filePath}: ${err.message}`);
    }
  }
};

module.exports = {
  extractTextFromFile,
  cleanupFile,
};
