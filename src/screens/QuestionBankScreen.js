import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { questionBankService } from '../services/api';

const QuestionBankScreen = () => {
  const { theme } = useTheme();
  const colors = theme.colors;

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Gemini API Key state
  const [geminiApiKey, setGeminiApiKey] = useState(() => {
    if (Platform.OS === 'web') {
      return localStorage.getItem('gemini_api_key') || '';
    }
    return '';
  });

  // Filters state
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [selectedLesson, setSelectedLesson] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Import Modal State
  const [isImportModalVisible, setIsImportModalVisible] = useState(false);
  const [uploadingBook, setUploadingBook] = useState(false);
  const [importStep, setImportStep] = useState(0); // 0: select, 1: extracting, 2: preview/review
  const [extractedQuestions, setExtractedQuestions] = useState([]);
  const [importError, setImportError] = useState('');
  const [importSubject, setImportSubject] = useState('Physics');
  const [importCustomSubject, setImportCustomSubject] = useState('');
  const [importLesson, setImportLesson] = useState('');
  const [loadingStatus, setLoadingStatus] = useState('Reading PDF...');

  // Add Question Modal State
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [newQText, setNewQText] = useState('');
  const [newQSubject, setNewQSubject] = useState('Physics');
  const [newQCustomSubject, setNewQCustomSubject] = useState('');
  const [newQLesson, setNewQLesson] = useState('');
  const [newQExam, setNewQExam] = useState('JEE Main');
  const [newQOptions, setNewQOptions] = useState(['', '', '', '']);
  const [newQCorrectIdx, setNewQCorrectIdx] = useState(0);
  const [newQSolution, setNewQSolution] = useState('');
  const [newQHasDiagram, setNewQHasDiagram] = useState(false);
  const [newQDiagramUrl, setNewQDiagramUrl] = useState('');

  const baseSubjects = ['Physics', 'Chemistry', 'Mathematics', 'Biology'];
  const subjects = ['All', ...Array.from(new Set([...baseSubjects, ...questions.map(q => q.subject).filter(Boolean)])), 'Other'];
  const lessonsBySubject = questions.reduce((acc, q) => {
    if (!q.subject || !q.lesson) return acc;
    acc[q.subject] = acc[q.subject] || ['All'];
    if (!acc[q.subject].includes(q.lesson)) acc[q.subject].push(q.lesson);
    return acc;
  }, { All: ['All'] });

  baseSubjects.forEach((subject) => {
    lessonsBySubject[subject] = lessonsBySubject[subject] || ['All'];
  });

  useEffect(() => {
    fetchQuestions();
  }, [selectedSubject, selectedLesson]);

  const fetchQuestions = async () => {
    setLoading(true);
    const sub = selectedSubject === 'All' ? null : selectedSubject;
    const les = selectedLesson === 'All' ? null : selectedLesson;
    const res = await questionBankService.getQuestions(sub, les);
    if (res.data) {
      setQuestions(res.data);
    }
    setLoading(false);
  };

  const handleDeleteQuestion = async (question) => {
    // On web, use window.confirm for reliable async handling
    let confirmed;
    if (Platform.OS === 'web') {
      confirmed = window.confirm(`Are you sure you want to delete this question?`);
    } else {
      confirmed = await new Promise((resolve) => {
        Alert.alert(
          'Delete Question',
          `Are you sure you want to delete this question?`,
          [
            { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
          ],
          { cancelable: true, onDismiss: () => resolve(false) }
        );
      });
    }

    if (!confirmed) return;

    const { error } = await questionBankService.deleteQuestion(question.id);
    if (error) {
      console.error('Delete question error:', error);
      Alert.alert('Delete Failed', error?.message || 'Unable to delete question.');
    } else {
      fetchQuestions();
    }
  };

  const loadPdfJs = () => {
    return new Promise((resolve, reject) => {
      if (window.pdfjsLib) {
        resolve(window.pdfjsLib);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js';
      script.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      };
      script.onerror = () => {
        reject(new Error('Failed to load PDF parsing engine.'));
      };
      document.head.appendChild(script);
    });
  };

  const extractTextFromPDF = async (arrayBuffer) => {
    const pdfjsLib = await loadPdfJs();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = "";
    const pagesToParse = Math.min(pdf.numPages, 10);
    for (let i = 1; i <= pagesToParse; i++) {
      try {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item) => item.str).join(" ");
        fullText += pageText + "\n";
      } catch (err) {
        console.log(`Failed to parse page ${i}`, err);
      }
    }
    return fullText;
  };

  const parseQuestionsFromText = (text, fileName) => {
    const cleanText = text.replace(/\s+/g, ' ');
    const blocks = cleanText.split(/\s(?=\b\d+[\.\)]\s+)/);
    const parsedQuestions = [];

    blocks.forEach((block, index) => {
      const trimmed = block.trim();
      if (!trimmed) return;

      const optAReg = /[\(\[\{]?[aA][\.\)\s\]\}]+(.*?)(?=[\(\[\{]?[bB][\.\)\s\]\}]|$)/;
      const optBReg = /[\(\[\{]?[bB][\.\)\s\]\}]+(.*?)(?=[\(\[\{]?[cC][\.\)\s\]\}]|$)/;
      const optCReg = /[\(\[\{]?[cC][\.\)\s\]\}]+(.*?)(?=[\(\[\{]?[dD][\.\)\s\]\}]|$)/;
      const optDReg = /[\(\[\{]?[dD][\.\)\s\]\}]+(.*?)(?=$)/;

      const matchA = trimmed.match(optAReg);
      const matchB = trimmed.match(optBReg);
      const matchC = trimmed.match(optCReg);
      const matchD = trimmed.match(optDReg);

      if (matchA && matchB && matchC && matchD) {
        const qTextEndIdx = trimmed.search(/[\(\[\{]?[aA][\.\)\s\]\}]+/);
        let qText = trimmed.substring(0, qTextEndIdx).trim();
        qText = qText.replace(/^\d+[\.\)]\s*/, '');

        const optA = matchA[1].trim();
        const optB = matchB[1].trim();
        const optC = matchC[1].trim();
        const optD = matchD[1].trim();

        parsedQuestions.push({
          id: `pdf_ext_${index}_${Date.now()}`,
          subject: 'Physics',
          lesson: 'Extracted Topic',
          type: 'MCQ',
          question_text: qText,
          has_diagram: false,
          options: [optA, optB, optC, optD],
          correct_indices: [0],
          exam_tag: 'Extracted',
          solution_text: `Extracted from actual PDF file: ${fileName}`,
        });
      }
    });

    return parsedQuestions;
  };

  const getImportTaxonomy = () => ({
    subject: importSubject === 'Other' ? importCustomSubject.trim() : importSubject,
    lesson: importLesson.trim(),
  });

  const normalizeImportedQuestions = (items, source) => {
    const taxonomy = getImportTaxonomy();
    return items
      .filter(item => item?.question_text && Array.isArray(item.options) && item.options.length >= 4)
      .map((item, idx) => ({
        id: item.id || `${source}_${idx}_${Date.now()}`,
        subject: taxonomy.subject,
        lesson: taxonomy.lesson,
        type: item.type || 'MCQ',
        question_text: item.question_text,
        has_diagram: Boolean(item.has_diagram),
        diagram_url: item.diagram_url || null,
        options: item.options.slice(0, 4),
        correct_indices: Array.isArray(item.correct_indices) && item.correct_indices.length > 0 ? item.correct_indices : [0],
        marks: item.marks || 4,
        exam_tag: item.exam_tag || 'JEE/NEET',
        solution_text: item.solution_text || null,
        source,
      }));
  };

  const callGeminiAPI = async (text, base64File, mimeType) => {
    if (!geminiApiKey.trim()) {
      throw new Error('Gemini API Key is missing. Please configure it in Settings or the uploader.');
    }

    // Try gemini-1.5-flash FIRST (most reliable free tier), then 2.0 as bonus
    const apiConfigs = [
      { version: 'v1beta', model: 'gemini-1.5-flash' },
      { version: 'v1', model: 'gemini-1.5-flash' },
      { version: 'v1beta', model: 'gemini-1.5-flash-latest' },
      { version: 'v1beta', model: 'gemini-2.0-flash' },
      { version: 'v1beta', model: 'gemini-1.5-pro' },
    ];

    let lastError = null;
    let attemptNum = 0;

    for (const config of apiConfigs) {
      attemptNum++;
      setLoadingStatus(`Trying model: ${config.model} (attempt ${attemptNum}/${apiConfigs.length})...`);
      try {
        let payload;
        if (base64File) {
          payload = {
            contents: [{
              parts: [
                {
                  inline_data: {
                    mime_type: mimeType || 'application/pdf',
                    data: base64File
                  }
                },
                {
                  text: `You are an exam question extraction engine for JEE/NEET/academic textbooks.

Your task is to read the uploaded PDF and extract only the exercise or question-bank questions relevant for test creation.

Instructions:

1. Ignore theory pages, explanatory text, chapter introductions, solved examples, answer keys, advertisements, indexes, blank pages, and non-question content.
2. Focus on unsolved exercise questions, MCQs, assertion-reason questions, true/false, fill in the blanks, and numerical questions.
3. Preserve the exact question wording as much as possible.
4. If options are present, extract them separately as option_a, option_b, option_c, option_d.
5. If the correct answer is clearly available in the same page or nearby answer section, extract it. Otherwise set correct_answer to null.
6. If a question contains a diagram that is necessary to understand it, mark has_diagram as true and include a short diagram_note.
7. Group questions under the provided subject and topic.
8. Remove duplicate questions.
9. If a page contains explanation text mixed with questions, extract only the question parts.
10. Return only valid JSON. Do not include markdown, commentary, or extra text.

Return output in this format:

{
"subject": "${getImportTaxonomy().subject}",
"topic": "${getImportTaxonomy().lesson}",
"questions": [
{
"question_number": 1,
"question_text": "string",
"question_type": "mcq",
"option_a": "string or null",
"option_b": "string or null",
"option_c": "string or null",
"option_d": "string or null",
"correct_answer": "A/B/C/D or actual answer or null",
"difficulty": "easy | medium | hard | null",
"has_diagram": true,
"diagram_note": "short description or null",
"source_page": 1
}
]
}`
                }
              ]
            }],
            generationConfig: {
              temperature: 0.1,
            },
          };
        } else {
          payload = {
            contents: [{
              parts: [
                {
                  text: `You are an exam question extraction engine for JEE/NEET/academic textbooks.

Your task is to read the uploaded PDF and extract only the exercise or question-bank questions relevant for test creation.

Below is the raw text extracted from the document:
TEXT:
${text.substring(0, 30000)}

Instructions:

1. Ignore theory pages, explanatory text, chapter introductions, solved examples, answer keys, advertisements, indexes, blank pages, and non-question content.
2. Focus on unsolved exercise questions, MCQs, assertion-reason questions, true/false, fill in the blanks, and numerical questions.
3. Preserve the exact question wording as much as possible.
4. If options are present, extract them separately as option_a, option_b, option_c, option_d.
5. If the correct answer is clearly available in the same page or nearby answer section, extract it. Otherwise set correct_answer to null.
6. If a question contains a diagram that is necessary to understand it, mark has_diagram as true and include a short diagram_note.
7. Group questions under the provided subject and topic.
8. Remove duplicate questions.
9. If a page contains explanation text mixed with questions, extract only the question parts.
10. Return only valid JSON. Do not include markdown, commentary, or extra text.

Return output in this format:

{
"subject": "${getImportTaxonomy().subject}",
"topic": "${getImportTaxonomy().lesson}",
"questions": [
{
"question_number": 1,
"question_text": "string",
"question_type": "mcq",
"option_a": "string or null",
"option_b": "string or null",
"option_c": "string or null",
"option_d": "string or null",
"correct_answer": "A/B/C/D or actual answer or null",
"difficulty": "easy | medium | hard | null",
"has_diagram": true,
"diagram_note": "short description or null",
"source_page": 1
}
]
}`
                }
              ]
            }],
            generationConfig: {
              temperature: 0.1,
            },
          };
        }

        const url = `https://generativelanguage.googleapis.com/${config.version}/models/${config.model}:generateContent?key=${geminiApiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          const errMsg = errorData?.error?.message || `Error code ${response.status}`;
          
          // Retry on: model not found (404), quota exceeded (429), or rate limit
          const shouldRetry = 
            response.status === 404 ||
            response.status === 429 ||
            errMsg.toLowerCase().includes('not found') ||
            errMsg.toLowerCase().includes('not supported') ||
            errMsg.toLowerCase().includes('quota') ||
            errMsg.toLowerCase().includes('rate limit') ||
            errMsg.toLowerCase().includes('exceeded');

          if (shouldRetry) {
            console.log(`Model ${config.model} (${config.version}) failed (${response.status}), trying next...`);
            lastError = new Error(errMsg);
            // Small delay before trying next model
            await new Promise(r => setTimeout(r, 1000));
            continue;
          }
          throw new Error(errMsg);
        }

        const data = await response.json();
        let responseText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!responseText) {
          throw new Error('Empty response from Gemini.');
        }

        responseText = responseText.replace(/```json|```/g, '').trim();

        try {
          const parsedObj = JSON.parse(responseText);
          const jsonArr = parsedObj.questions || (Array.isArray(parsedObj) ? parsedObj : []);
          
          return jsonArr.map((item, idx) => {
            let correctIndices = [0];
            const correctAns = String(item.correct_answer || '').toUpperCase();
            
            if (correctAns === 'A' || correctAns.includes('(A)')) correctIndices = [0];
            else if (correctAns === 'B' || correctAns.includes('(B)')) correctIndices = [1];
            else if (correctAns === 'C' || correctAns.includes('(C)')) correctIndices = [2];
            else if (correctAns === 'D' || correctAns.includes('(D)')) correctIndices = [3];
            else if (item.correct_indices) correctIndices = item.correct_indices;

            const opts = [];
            if (item.options && Array.isArray(item.options)) {
              opts.push(...item.options.slice(0, 4));
            } else {
              opts.push(item.option_a || 'Option A');
              opts.push(item.option_b || 'Option B');
              opts.push(item.option_c || 'Option C');
              opts.push(item.option_d || 'Option D');
            }

            // Ensure we have exactly 4 options
            while(opts.length < 4) opts.push('Option');

            return {
              id: `gemini_ext_${idx}_${Date.now()}`,
              type: 'MCQ',
              question_text: item.question_text || 'Untitled Question',
              has_diagram: Boolean(item.has_diagram),
              options: opts,
              correct_indices: correctIndices,
              exam_tag: 'JEE/NEET',
              solution_text: item.diagram_note ? `Note: ${item.diagram_note}` : (item.solution_text || 'No explanation provided.'),
            };
          });
        } catch (parseErr) {
          console.log('Gemini output parse error:', responseText);
          throw new Error('Failed to parse Gemini output as standard JSON. Please verify your API Key and document contents.');
        }
      } catch (err) {
        lastError = err;
        console.log(`Failed config ${config.model} (${config.version}):`, err.message);
        // Retry on quota/rate limit/not-found errors, throw immediately on others
        const isRetryable = 
          err.message.toLowerCase().includes('not found') ||
          err.message.toLowerCase().includes('not supported') ||
          err.message.toLowerCase().includes('quota') ||
          err.message.toLowerCase().includes('rate limit') ||
          err.message.toLowerCase().includes('exceeded') ||
          err.message.includes('404') ||
          err.message.includes('429');
        if (!isRetryable) {
          throw err;
        }
      }
    }

    throw lastError || new Error('All Gemini API configurations failed.');
  };

  const handleDocumentPick = async () => {
    try {
      setImportError('');
      const taxonomy = getImportTaxonomy();
      if (!taxonomy.subject || !taxonomy.lesson) {
        setImportError('Select a subject and enter the lesson/topic before importing.');
        return;
      }
      if (!geminiApiKey.trim()) {
        setImportError('API Key Required: Please enter your free Gemini API Key in the upload box before selecting a file.');
        return;
      }

      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/csv'],
        copyToCacheDirectory: true,
      });

      if (res.canceled || !res.assets || res.assets.length === 0) {
        return;
      }

      const pickedFile = res.assets[0];
      setImportStep(1); // Show extraction progress

      if (pickedFile.name.toLowerCase().endsWith('.csv')) {
        if (Platform.OS === 'web' && pickedFile.file) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const csvText = e.target.result;
            parseAndLoadCSV(csvText);
          };
          reader.readAsText(pickedFile.file);
        } else {
          try {
            const response = await fetch(pickedFile.uri);
            const csvText = await response.text();
            parseAndLoadCSV(csvText);
          } catch (err) {
            setImportError('Failed to read the picked CSV file.');
            setImportStep(0);
          }
        }
      } else {
        // Real PDF parsing with Gemini!
        try {
          // 1. Read file bytes
          setLoadingStatus('Step 1/3: Reading PDF file...');
          let arrayBuffer;
          if (Platform.OS === 'web' && pickedFile.file) {
            arrayBuffer = await pickedFile.file.arrayBuffer();
          } else {
            const response = await fetch(pickedFile.uri);
            arrayBuffer = await response.arrayBuffer();
          }

          // 2. Extract text with PDF.js
          setLoadingStatus('Step 2/3: Extracting text from PDF pages...');
          let extractedText = '';
          try {
            extractedText = await extractTextFromPDF(arrayBuffer);
          } catch (pdfJsErr) {
            console.log('PDF.js text extraction failed, falling back to base64 vision:', pdfJsErr);
          }

          // 3. Send to Gemini
          setLoadingStatus('Step 3/3: Sending to Gemini AI for MCQ extraction...');
          let parsedList = [];
          if (extractedText && extractedText.trim().length > 100) {
            parsedList = await callGeminiAPI(extractedText, null, null);
          } else {
            // PDF is scanned or failed to extract text - convert whole PDF to base64 for multimodal vision!
            let base64String = '';
            if (Platform.OS === 'web' && pickedFile.file) {
              const reader = new FileReader();
              const base64Promise = new Promise((resolve, reject) => {
                reader.onload = () => resolve(reader.result.split(',')[1]);
                reader.onerror = reject;
              });
              reader.readAsDataURL(pickedFile.file);
              base64String = await base64Promise;
            } else {
              const response = await fetch(pickedFile.uri);
              const blob = await response.blob();
              const reader = new FileReader();
              const base64Promise = new Promise((resolve, reject) => {
                reader.onloadend = () => resolve(reader.result.split(',')[1]);
                reader.onerror = reject;
              });
              reader.readAsDataURL(blob);
              base64String = await base64Promise;
            }

            parsedList = await callGeminiAPI(null, base64String, 'application/pdf');
          }

          if (!parsedList || parsedList.length === 0) {
            throw new Error('No multiple-choice questions could be found in the PDF.');
          }

          setExtractedQuestions(normalizeImportedQuestions(parsedList, 'pdf_import'));
          setImportStep(2);

        } catch (pdfErr) {
          console.log('Gemini PDF extraction error:', pdfErr);
          setImportError(`Gemini Extraction Error: ${pdfErr.message || 'Check your API key validity and internet connection.'}`);
          setImportStep(0);
        }
      }
    } catch (error) {
      console.log('Document picking error:', error);
      setImportError(`Error picking file: ${error.message}`);
      setImportStep(0);
    }
  };

  const parseAndLoadCSV = (text) => {
    try {
      const lines = text.split('\n');
      const parsed = [];
      
      // Parse header line
      const headers = lines[0] ? lines[0].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(h => h.toLowerCase().trim().replace(/^"|"$/g, '')) : [];
      
      const findIndex = (exactMatch, partialMatch, defaultIdx) => {
        let idx = headers.findIndex(h => exactMatch.includes(h));
        if (idx !== -1) return idx;
        idx = headers.findIndex(h => partialMatch.some(p => h.includes(p)));
        if (idx !== -1) return idx;
        return defaultIdx;
      };

      const iQ = findIndex(['question_text', 'question'], ['question_text'], 0);
      const iA = findIndex(['option_a', 'optiona'], ['option_a', 'option a'], 1);
      const iB = findIndex(['option_b', 'optionb'], ['option_b', 'option b'], 2);
      const iC = findIndex(['option_c', 'optionc'], ['option_c', 'option c'], 3);
      const iD = findIndex(['option_d', 'optiond'], ['option_d', 'option d'], 4);
      const iAns = findIndex(['correct_answer', 'correctoption', 'answer'], ['correct'], 5);
      const iSub = findIndex(['subject'], ['subject'], 6);
      const iLes = findIndex(['topic', 'lesson'], ['topic', 'lesson'], 7);

      // Start from 1 if header exists (has recognizable columns), otherwise 0
      const hasHeaders = headers.some(h => ['question', 'option', 'subject', 'topic'].some(keyword => h.includes(keyword)));
      const startIndex = hasHeaders ? 1 : 0;

      for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        // Simple comma parser
        const cols = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/); 
        
        if (cols.length >= 6) {
          const getCol = (idx) => cols[idx] ? cols[idx].replace(/^"|"$/g, '').trim() : '';

          const qText = getCol(iQ);
          const optA = getCol(iA);
          const optB = getCol(iB);
          const optC = getCol(iC);
          const optD = getCol(iD);
          const correctOptStr = getCol(iAns).toUpperCase(); // A, B, C, D
          
          if (!qText || (!optA && !optB)) continue;

          const sub = getCol(iSub) || 'Physics';
          const les = getCol(iLes) || 'General';
          
          let correctIdx = 0;
          if (correctOptStr === 'B') correctIdx = 1;
          if (correctOptStr === 'C') correctIdx = 2;
          if (correctOptStr === 'D') correctIdx = 3;

          parsed.push({
            id: `csv_ext_${i}`,
            subject: sub,
            lesson: les,
            type: 'MCQ',
            question_text: qText,
            has_diagram: false,
            options: [optA, optB, optC, optD],
            correct_indices: [correctIdx],
            exam_tag: 'Practice',
            solution_text: 'Uploaded via CSV import template.',
          });
        }
      }
      
      if (parsed.length === 0) {
        throw new Error('No valid question rows found in the CSV file. Format: Question,OptionA,OptionB,OptionC,OptionD,CorrectOption(A/B/C/D),Subject,Lesson');
      }
      
      setExtractedQuestions(normalizeImportedQuestions(parsed, 'csv_import'));
      setImportStep(2);
    } catch (err) {
      Alert.alert('CSV Parsing Error', err.message || 'Please check your CSV format.');
      setImportStep(0);
    }
  };

  const handleSaveImportedQuestions = async () => {
    const { data, error } = await questionBankService.addBulk(extractedQuestions);
    if (error) {
      Alert.alert('Save Failed', error.message || 'Could not save imported questions.');
      return;
    }
    await fetchQuestions();
    setIsImportModalVisible(false);
    setImportStep(0);
    setExtractedQuestions([]);
    Alert.alert('Success', `${data?.length || 0} extracted questions saved to the database.`);
  };

  const handleSaveManualQuestion = async () => {
    if (!newQText.trim() || !newQLesson.trim()) {
      Alert.alert('Validation Error', 'Question text and Lesson/Topic are required.');
      return;
    }
    if (newQOptions.some(opt => !opt.trim())) {
      Alert.alert('Validation Error', 'Please fill in all four options.');
      return;
    }

    const newQuestion = {
      subject: newQSubject === 'Other' ? newQCustomSubject.trim() : newQSubject,
      lesson: newQLesson.trim(),
      type: 'MCQ',
      question_text: newQText.trim(),
      has_diagram: newQHasDiagram,
      diagram_url: newQHasDiagram ? (newQDiagramUrl || 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400') : null,
      options: newQOptions.map(opt => opt.trim()),
      correct_indices: [newQCorrectIdx],
      exam_tag: newQExam,
      solution_text: newQSolution.trim(),
    };

    const res = await questionBankService.addQuestion(newQuestion);
    if (res.data) {
      fetchQuestions();
      setIsAddModalVisible(false);
      // Reset form
      setNewQText('');
      setNewQCustomSubject('');
      setNewQLesson('');
      setNewQOptions(['', '', '', '']);
      setNewQCorrectIdx(0);
      setNewQSolution('');
      setNewQHasDiagram(false);
      setNewQDiagramUrl('');
      Alert.alert('Success', 'Question added successfully to the bank.');
    }
  };

  const filteredQuestions = questions.filter(q =>
    q.question_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
    q.lesson.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.contentContainer,
          Platform.OS === 'web' && { height: 'calc(100vh - 64px)', flexGrow: 0, flexBasis: 'auto' },
        ]}
        showsVerticalScrollIndicator={true}
      >
        <ScreenHeader
          title="Global Question Bank"
          subtitle="Manage, upload books, and filter questions for JEE/NEET exams."
        />

        {/* Top Action Buttons */}
        <View style={styles.actionHeader}>
          <Button
            title="Import PDF / CSV (AI)"
            variant="primary"
            icon="document-attach-outline"
            onPress={() => setIsImportModalVisible(true)}
            style={{ flex: 1 }}
          />
          <Button
            title="Add Question"
            variant="outline"
            icon="add-circle-outline"
            onPress={() => setIsAddModalVisible(true)}
            style={{ flex: 1 }}
          />
        </View>

        {/* Filters */}
        <View style={[styles.filtersCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.filtersTitle, { color: colors.text }]}>Filter by Taxonomy</Text>

          {/* Search bar */}
          <View style={[styles.searchContainer, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <Ionicons name="search" size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search by keyword or topic..."
              placeholderTextColor={colors.textTertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* Subject filter row */}
          <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Subject</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {subjects.map(sub => (
              <TouchableOpacity
                key={sub}
                style={[
                  styles.filterChip,
                  selectedSubject === sub
                    ? { backgroundColor: colors.primary }
                    : { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1 },
                ]}
                onPress={() => {
                  setSelectedSubject(sub);
                  setSelectedLesson('All');
                }}
              >
                <Text style={{ color: selectedSubject === sub ? '#FFFFFF' : colors.textSecondary, ...FONTS.medium }}>
                  {sub}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Lesson filter row */}
          <Text style={[styles.filterLabel, { color: colors.textSecondary, marginTop: 12 }]}>Lesson / Unit</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {(lessonsBySubject[selectedSubject] || ['All']).map(les => (
              <TouchableOpacity
                key={les}
                style={[
                  styles.filterChip,
                  selectedLesson === les
                    ? { backgroundColor: colors.primary }
                    : { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1 },
                ]}
                onPress={() => setSelectedLesson(les)}
              >
                <Text style={{ color: selectedLesson === les ? '#FFFFFF' : colors.textSecondary, ...FONTS.medium }}>
                  {les}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Question List display */}
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
        ) : filteredQuestions.length === 0 ? (
          <View style={styles.emptyView}>
            <Ionicons name="documents-outline" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No questions found matching the filter.</Text>
          </View>
        ) : (
          <View style={styles.questionsContainer}>
            {filteredQuestions.map((q) => (
              <View
                key={q.id}
                style={[styles.questionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.qCardHeader, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', flex: 1 }}>
                    <Badge label={q.subject} type="subject" />
                    <Badge label={q.lesson} type="info" />
                    {q.exam_tag ? <Badge label={q.exam_tag} type="success" /> : null}
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteQuestion(q)}
                    style={{ padding: 6, backgroundColor: `${colors.error}15`, borderRadius: 8, marginLeft: 8 }}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.error} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.qText, { color: colors.text }]}>{q.question_text}</Text>

                {q.has_diagram && q.diagram_url && (
                  <Image source={{ uri: q.diagram_url }} style={styles.qDiagram} resizeMode="contain" />
                )}

                {/* Options display */}
                <View style={styles.optionsList}>
                  {q.options.map((opt, oIdx) => {
                    const isCorrect = q.correct_indices.includes(oIdx);
                    return (
                      <View
                        key={oIdx}
                        style={[
                          styles.optionItem,
                          {
                            backgroundColor: isCorrect ? `${colors.primary}12` : colors.surfaceElevated,
                            borderColor: isCorrect ? colors.primary : colors.border,
                            borderWidth: 1,
                          },
                        ]}
                      >
                        <Ionicons
                          name={isCorrect ? 'checkmark-circle' : 'ellipse-outline'}
                          size={18}
                          color={isCorrect ? colors.primary : colors.textSecondary}
                        />
                        <Text style={[styles.optionText, { color: colors.text }]}>{opt}</Text>
                      </View>
                    );
                  })}
                </View>

                {/* Explanatory solution */}
                {q.solution_text && (
                  <View style={[styles.solutionBox, { backgroundColor: colors.borderLight }]}>
                    <Text style={[styles.solutionTitle, { color: colors.text }]}>Solution Explanation:</Text>
                    <Text style={[styles.solutionText, { color: colors.textSecondary }]}>{q.solution_text}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* ======================================= */}
      {/* 📥 AI BOOK IMPORTING MODAL              */}
      {/* ======================================= */}
      <Modal visible={isImportModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Import Textbook (AI OCR)</Text>
              <TouchableOpacity onPress={() => { setIsImportModalVisible(false); setImportStep(0); }}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {importStep === 0 && (
              <View style={styles.importStep0}>
                <Ionicons name="cloud-upload" size={60} color={colors.primary} />
                <Text style={[styles.uploadLabel, { color: colors.text }]}>Upload JEE/NEET Textbook PDF or CSV</Text>
                <Text style={[styles.uploadSubLabel, { color: colors.textSecondary }]}>
                  Gemini AI will automatically filter out explanation pages, crop diagrams, and structure exercise questions.
                </Text>
                
                <View style={{ backgroundColor: `${colors.info}15`, padding: 12, borderRadius: 8, marginTop: 12, width: '100%', borderWidth: 1, borderColor: `${colors.info}30` }}>
                  <Text style={{ color: colors.info, fontSize: 12, ...FONTS.semiBold, marginBottom: 4 }}>
                    <Ionicons name="information-circle" size={14} /> Supported CSV Format
                  </Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 11, ...FONTS.regular, lineHeight: 16 }}>
                    Include the following column headers in any order:
                  </Text>
                  <Text style={{ color: colors.text, fontSize: 11, ...FONTS.medium, marginTop: 4, fontFamily: 'monospace', backgroundColor: colors.surfaceElevated, padding: 4, borderRadius: 4 }}>
                    question_text, option_a, option_b, option_c, option_d, correct_answer
                  </Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 10, ...FONTS.regular, marginTop: 4 }}>
                    Optional: subject, topic. Answers must be A, B, C, or D.
                  </Text>
                </View>

                <View style={styles.importConfigBlock}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Subject</Text>
                  <View style={styles.row}>
                    {[...baseSubjects, 'Other'].map(sub => (
                      <TouchableOpacity
                        key={sub}
                        style={[
                          styles.toggleBtn,
                          importSubject === sub ? { backgroundColor: colors.primary } : { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1 },
                        ]}
                        onPress={() => setImportSubject(sub)}
                      >
                        <Text style={{ color: importSubject === sub ? '#FFFFFF' : colors.textSecondary, ...FONTS.medium, fontSize: 12 }}>
                          {sub}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {importSubject === 'Other' && (
                    <TextInput
                      style={[styles.inputField, { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border, marginTop: 10 }]}
                      placeholder="New subject name"
                      placeholderTextColor={colors.textTertiary}
                      value={importCustomSubject}
                      onChangeText={setImportCustomSubject}
                    />
                  )}

                  <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 12 }]}>Lesson / Topic</Text>
                  <TextInput
                    style={[styles.inputField, { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border }]}
                    placeholder="Select existing topic or type a new one"
                    placeholderTextColor={colors.textTertiary}
                    value={importLesson}
                    onChangeText={setImportLesson}
                  />

                  {(lessonsBySubject[importSubject] || []).filter(lesson => lesson !== 'All').length > 0 && (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.chipRow, { marginTop: 8 }]}>
                      {(lessonsBySubject[importSubject] || []).filter(lesson => lesson !== 'All').map(lesson => (
                        <TouchableOpacity
                          key={lesson}
                          style={[styles.filterChip, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1 }]}
                          onPress={() => setImportLesson(lesson)}
                        >
                          <Text style={{ color: colors.textSecondary, ...FONTS.medium }}>{lesson}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  )}
                </View>

                <View style={{ width: '100%', marginVertical: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <Text style={{ fontSize: 13, color: colors.text, ...FONTS.semiBold }}>
                      🔑 Gemini API Key (Free Tier)
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        if (Platform.OS === 'web') {
                          window.open('https://aistudio.google.com/app/apikey', '_blank');
                        }
                      }}
                    >
                      <Text style={{ fontSize: 11, color: colors.primary, ...FONTS.semiBold }}>Get Free Key →</Text>
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={[styles.inputField, { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: geminiApiKey.length > 10 ? colors.success : colors.border }]}
                    placeholder="Paste your Gemini API Key here..."
                    placeholderTextColor={colors.textTertiary}
                    secureTextEntry={false}
                    value={geminiApiKey}
                    onChangeText={(val) => {
                      setGeminiApiKey(val);
                      if (Platform.OS === 'web') {
                        localStorage.setItem('gemini_api_key', val);
                      }
                    }}
                  />
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <Text style={{ fontSize: 10, color: colors.textTertiary, flex: 1 }}>
                      Free quota: 15 requests/min • 1M tokens/day on gemini-1.5-flash
                    </Text>
                    {geminiApiKey.length > 10 && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="checkmark-circle" size={14} color={colors.success} />
                        <Text style={{ fontSize: 10, color: colors.success, ...FONTS.semiBold }}>Key saved</Text>
                      </View>
                    )}
                  </View>
                </View>

                {importError ? (
                  <View style={{ width: '100%', padding: 10, backgroundColor: '#FEE2E2', borderRadius: 8, marginVertical: 8, borderWidth: 1, borderColor: '#FCA5A5' }}>
                    <Text style={{ color: '#B91C1C', fontSize: 12, ...FONTS.medium }}>
                      {importError}
                    </Text>
                  </View>
                ) : null}

                <Button
                  title="Select File from Device"
                  variant="primary"
                  onPress={handleDocumentPick}
                  style={{ width: '100%', marginTop: 12 }}
                />

                {importError ? (
                  <TouchableOpacity 
                    onPress={async () => {
                      setImportError('');
                      setImportStep(1);
                      await new Promise(resolve => setTimeout(resolve, 1500));
                      const parsedData = [
                        {
                          id: 'demo_ext_1',
                          subject: 'Physics',
                          lesson: 'Thermodynamics',
                          type: 'MCQ',
                          question_text: `[Demo OCR Fallback] A thermodynamic system undergoes cyclic process. The net work done by the system in the cycle is equal to:`,
                          has_diagram: true,
                          diagram_url: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400',
                          options: ['Net heat input', 'Zero', 'Change in internal energy', 'Initial pressure times volume'],
                          correct_indices: [0],
                          exam_tag: 'JEE Main',
                          solution_text: 'In a complete cycle, change in internal energy ΔU = 0. Therefore, from First Law of Thermodynamics, Q_net = W_net.',
                        },
                        {
                          id: 'demo_ext_2',
                          subject: 'Chemistry',
                          lesson: 'Organic Chemistry',
                          type: 'MCQ',
                          question_text: `[Demo OCR Fallback] The major product of acid-catalyzed dehydration of 2-butanol is:`,
                          has_diagram: false,
                          options: ['1-butene', 'trans-2-butene', 'cis-2-butene', '2-butanone'],
                          correct_indices: [1],
                          exam_tag: 'NEET',
                          solution_text: 'Acid-catalyzed dehydration follows Zaitsev\'s rule, where the more substituted and more stable trans-alkene is the major product.',
                        }
                      ];
                      setExtractedQuestions(normalizeImportedQuestions(parsedData, 'demo_import'));
                      setImportStep(2);
                    }}
                    style={{ marginTop: 12 }}
                  >
                    <Text style={{ color: colors.primary, fontSize: 12, ...FONTS.bold, textAlign: 'center', textDecorationLine: 'underline' }}>
                      Bypass API error and load Demo Questions instead
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            )}

            {importStep === 1 && (
              <View style={styles.importStep1}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.progressText, { color: colors.text }]}>Processing your PDF...</Text>
                {/* Live status message */}
                <View style={{ backgroundColor: `${colors.primary}15`, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10, marginTop: 12, width: '100%' }}>
                  <Text style={{ color: colors.primary, fontSize: 12, ...FONTS.semiBold, textAlign: 'center' }}>
                    {loadingStatus}
                  </Text>
                </View>
                <Text style={[styles.progressSubText, { color: colors.textTertiary, marginTop: 12 }]}>
                  If a model hits quota limit, it automatically tries the next available free model.
                </Text>
                <Text style={{ color: colors.textTertiary, fontSize: 10, marginTop: 6, textAlign: 'center' }}>
                  This may take 15–45 seconds depending on PDF size...
                </Text>
              </View>
            )}

            {importStep === 2 && (
              <View style={{ flex: 1 }}>
                <Text style={[styles.previewHeading, { color: colors.text }]}>
                  Review Extracted Questions ({extractedQuestions.length})
                </Text>
                <ScrollView style={styles.previewScroll}>
                  {extractedQuestions.map((eq, index) => (
                    <View key={index} style={[styles.previewCard, { borderColor: colors.border }]}>
                      <Text style={[styles.previewNum, { color: colors.primary }]}>Question {index + 1}</Text>
                      <Text style={[styles.previewText, { color: colors.text }]}>{eq.question_text}</Text>
                      {eq.has_diagram && eq.diagram_url && (
                        <Image source={{ uri: eq.diagram_url }} style={styles.previewImage} resizeMode="contain" />
                      )}
                      <View style={styles.previewOptions}>
                        {eq.options.map((opt, oIdx) => (
                          <Text
                            key={oIdx}
                            style={{
                              color: eq.correct_indices.includes(oIdx) ? colors.primary : colors.textSecondary,
                              ...FONTS.medium,
                              fontSize: 13,
                              marginTop: 2,
                            }}
                          >
                            {String.fromCharCode(65 + oIdx)}. {opt}
                          </Text>
                        ))}
                      </View>
                    </View>
                  ))}
                </ScrollView>
                <View style={styles.previewActions}>
                  <Button
                    title="Cancel"
                    variant="outline"
                    onPress={() => setImportStep(0)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Approve & Save"
                    variant="primary"
                    onPress={handleSaveImportedQuestions}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ======================================= */}
      {/* ✍️ ADD MANUAL QUESTION MODAL            */}
      {/* ======================================= */}
      <Modal visible={isAddModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContentLarge, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add New Question</Text>
              <TouchableOpacity onPress={() => setIsAddModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1, paddingVertical: 12 }}>
              <View style={styles.inputGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Subject</Text>
                <View style={styles.row}>
                  {['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Other'].map(sub => (
                    <TouchableOpacity
                      key={sub}
                      style={[
                        styles.toggleBtn,
                        newQSubject === sub ? { backgroundColor: colors.primary } : { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1 },
                      ]}
                      onPress={() => setNewQSubject(sub)}
                    >
                      <Text style={{ color: newQSubject === sub ? '#FFFFFF' : colors.textSecondary, ...FONTS.medium, fontSize: 12 }}>
                        {sub}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {newQSubject === 'Other' && (
                <View style={styles.inputGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Custom Subject *</Text>
                  <TextInput
                    style={[styles.inputField, { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border }]}
                    placeholder="e.g. History"
                    placeholderTextColor={colors.textTertiary}
                    value={newQCustomSubject}
                    onChangeText={setNewQCustomSubject}
                  />
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Lesson / Chapter Topic *</Text>
                <TextInput
                  style={[styles.inputField, { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border }]}
                  placeholder="e.g. Thermodynamics"
                  placeholderTextColor={colors.textTertiary}
                  value={newQLesson}
                  onChangeText={setNewQLesson}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Exam Category</Text>
                <View style={styles.row}>
                  {['JEE Main', 'JEE Advanced', 'NEET'].map(ex => (
                    <TouchableOpacity
                      key={ex}
                      style={[
                        styles.toggleBtn,
                        newQExam === ex ? { backgroundColor: colors.primary } : { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1 },
                      ]}
                      onPress={() => setNewQExam(ex)}
                    >
                      <Text style={{ color: newQExam === ex ? '#FFFFFF' : colors.textSecondary, ...FONTS.medium, fontSize: 12 }}>
                        {ex}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Question Text *</Text>
                <TextInput
                  style={[styles.inputFieldMulti, { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border }]}
                  multiline={true}
                  numberOfLines={4}
                  placeholder="Enter the question text here..."
                  placeholderTextColor={colors.textTertiary}
                  value={newQText}
                  onChangeText={setNewQText}
                />
              </View>

              {/* Options */}
              <View style={styles.inputGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Options & Correct Answer</Text>
                {newQOptions.map((opt, index) => (
                  <View key={index} style={styles.optionInputRow}>
                    <TouchableOpacity
                      style={[
                        styles.optionCorrectIndicator,
                        { backgroundColor: newQCorrectIdx === index ? colors.primary : colors.surfaceElevated },
                      ]}
                      onPress={() => setNewQCorrectIdx(index)}
                    >
                      <Text style={{ color: '#FFFFFF', ...FONTS.bold }}>{String.fromCharCode(65 + index)}</Text>
                    </TouchableOpacity>
                    <TextInput
                      style={[styles.optionTextInput, { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border }]}
                      placeholder={`Option ${index + 1}`}
                      placeholderTextColor={colors.textTertiary}
                      value={opt}
                      onChangeText={(text) => {
                        const copy = [...newQOptions];
                        copy[index] = text;
                        setNewQOptions(copy);
                      }}
                    />
                  </View>
                ))}
              </View>

              {/* Diagram toggle */}
              <View style={styles.toggleRow}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Does this question have a diagram?</Text>
                <TouchableOpacity
                  style={[styles.toggleBtn, { paddingHorizontal: 16 }]}
                  onPress={() => setNewQHasDiagram(!newQHasDiagram)}
                >
                  <Text style={{ color: colors.primary, ...FONTS.bold }}>
                    {newQHasDiagram ? 'YES (Enabled)' : 'NO (Disabled)'}
                  </Text>
                </TouchableOpacity>
              </View>

              {newQHasDiagram && (
                <View style={styles.inputGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Diagram Image URL (Supabase CDN)</Text>
                  <TextInput
                    style={[styles.inputField, { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border }]}
                    placeholder="Enter diagram image URL"
                    placeholderTextColor={colors.textTertiary}
                    value={newQDiagramUrl}
                    onChangeText={setNewQDiagramUrl}
                  />
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Solution explanation</Text>
                <TextInput
                  style={[styles.inputFieldMulti, { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border }]}
                  multiline={true}
                  numberOfLines={3}
                  placeholder="Explain step-by-step solution here..."
                  placeholderTextColor={colors.textTertiary}
                  value={newQSolution}
                  onChangeText={setNewQSolution}
                />
              </View>
            </ScrollView>

            <View style={styles.previewActions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setIsAddModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Add to Bank"
                variant="primary"
                onPress={handleSaveManualQuestion}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: SIZES.padding,
    paddingBottom: 48,
    flexGrow: 1,
  },
  actionHeader: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  filtersCard: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 16,
    marginBottom: 20,
  },
  filtersTitle: {
    fontSize: SIZES.md,
    ...FONTS.bold,
    marginBottom: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: SIZES.sm,
    ...FONTS.regular,
  },
  filterLabel: {
    fontSize: SIZES.xs,
    ...FONTS.bold,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  chipRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  questionsContainer: {
    gap: 16,
  },
  questionCard: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 18,
  },
  qCardHeader: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  qText: {
    fontSize: SIZES.md,
    ...FONTS.medium,
    lineHeight: 22,
    marginBottom: 12,
  },
  qDiagram: {
    width: '100%',
    height: 180,
    borderRadius: SIZES.radius,
    marginBottom: 12,
  },
  optionsList: {
    gap: 8,
    marginBottom: 14,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  optionText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  solutionBox: {
    borderRadius: SIZES.radius,
    padding: 12,
    marginTop: 8,
  },
  solutionTitle: {
    fontSize: SIZES.xs,
    ...FONTS.bold,
    marginBottom: 4,
  },
  solutionText: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    lineHeight: 16,
  },
  emptyView: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 12,
  },
  emptyText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.padding,
  },
  modalContent: {
    width: '100%',
    maxWidth: 500,
    borderRadius: SIZES.radiusLg,
    padding: 20,
    maxHeight: '80%',
  },
  modalContentLarge: {
    width: '100%',
    maxWidth: 600,
    borderRadius: SIZES.radiusLg,
    padding: 20,
    height: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: SIZES.base,
    ...FONTS.bold,
    flex: 1,
  },
  importStep0: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 10,
  },
  uploadLabel: {
    fontSize: SIZES.md,
    ...FONTS.bold,
    textAlign: 'center',
  },
  uploadSubLabel: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: 12,
  },
  importStep1: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 16,
  },
  progressText: {
    fontSize: SIZES.md,
    ...FONTS.bold,
  },
  progressSubText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  previewHeading: {
    fontSize: SIZES.md,
    ...FONTS.bold,
    marginBottom: 12,
  },
  previewScroll: {
    flex: 1,
    marginBottom: 16,
  },
  previewCard: {
    borderWidth: 1,
    borderRadius: SIZES.radius,
    padding: 12,
    marginBottom: 12,
  },
  previewNum: {
    fontSize: SIZES.xs,
    ...FONTS.bold,
    marginBottom: 4,
  },
  previewText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 8,
  },
  previewImage: {
    width: '100%',
    height: 120,
    borderRadius: 6,
    marginBottom: 8,
  },
  previewOptions: {
    gap: 4,
  },
  previewActions: {
    flexDirection: 'row',
    gap: 12,
  },
  inputGroup: {
    marginBottom: 14,
  },
  importConfigBlock: {
    width: '100%',
    marginTop: 12,
  },
  fieldLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 6,
  },
  inputField: {
    borderWidth: 1,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: SIZES.sm,
    ...FONTS.regular,
  },
  inputFieldMulti: {
    borderWidth: 1,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: SIZES.sm,
    ...FONTS.regular,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  toggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  optionInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  optionCorrectIndicator: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionTextInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: SIZES.sm,
    ...FONTS.regular,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
});

export default QuestionBankScreen;
