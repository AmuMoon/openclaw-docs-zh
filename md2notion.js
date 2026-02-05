#!/usr/bin/env node
/**
 * Markdown to Notion Blocks Converter
 */

const fs = require('fs');
const path = require('path');

function markdownToNotionBlocks(markdown) {
  const lines = markdown.split('\n');
  const blocks = [];
  let currentList = null;
  let listType = null;

  for (let line of lines) {
    // Skip empty lines
    if (!line.trim()) continue;

    // Code block
    if (line.startsWith('```')) {
      continue; // Skip code block markers
    }

    // Inline code
    if (line.includes('`') && !line.startsWith('```')) {
      line = line.replace(/`([^`]+)`/g, (match, code) => {
        return JSON.stringify({ "code": true, "text": code });
      });
    }

    // Headers
    if (line.startsWith('# ')) {
      flushList();
      blocks.push({
        object: 'block',
        type: 'heading_1',
        heading_1: { rich_text: [{ text: { content: line.substring(2).trim() } }] }
      });
    } else if (line.startsWith('## ')) {
      flushList();
      blocks.push({
        object: 'block',
        type: 'heading_2',
        heading_2: { rich_text: [{ text: { content: line.substring(3).trim() } }] }
      });
    } else if (line.startsWith('### ')) {
      flushList();
      blocks.push({
        object: 'block',
        type: 'heading_3',
        heading_3: { rich_text: [{ text: { content: line.substring(4).trim() } }] }
      });
    }
    // Blockquote
    else if (line.startsWith('>')) {
      flushList();
      blocks.push({
        object: 'block',
        type: 'quote',
        quote: { rich_text: [{ text: { content: line.substring(1).trim() } }] }
      });
    }
    // Unordered list
    else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (currentList && listType !== 'bulleted_list_item') flushList();
      listType = 'bulleted_list_item';
      if (!currentList) currentList = [];
      currentList.push({
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: { rich_text: [{ text: { content: line.substring(2).trim() } }] }
      });
    }
    // Ordered list
    else if (/^\d+\.\s/.test(line)) {
      if (currentList && listType !== 'numbered_list_item') flushList();
      listType = 'numbered_list_item';
      if (!currentList) currentList = [];
      currentList.push({
        object: 'block',
        type: 'numbered_list_item',
        numbered_list_item: { rich_text: [{ text: { content: line.replace(/^\d+\.\s/, '').trim() } }] }
      });
    }
    // Table row
    else if (line.startsWith('|')) {
      // Skip tables for now
      continue;
    }
    // Regular paragraph
    else {
      flushList();
      // Clean up any remaining inline code markers
      let cleanText = line;
      try {
        cleanText = line.replace(/"\s*code":\s*true,\s*"text":\s*"([^"]+)"\s*/g, '$1');
      } catch (e) {}
      
      blocks.push({
        object: 'block',
        type: 'paragraph',
        paragraph: { rich_text: [{ text: { content: cleanText.trim() } }] }
      });
    }
  }

  flushList();
  return blocks;

  function flushList() {
    if (currentList) {
      blocks.push(...currentList);
      currentList = null;
      listType = null;
    }
  }
}

module.exports = { markdownToNotionBlocks };
