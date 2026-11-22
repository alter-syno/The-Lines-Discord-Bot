const { BACKUP_JOKES, BACKUP_FACTS } = require('./GeneralChatConstants');
const { CHAT_API, HTTP_USER_AGENTS } = require('../../api/api');

function decodeHtmlEntities(str) {
    if (!str) return '';
    return str
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&eacute;/g, 'é')
        .replace(/&aacute;/g, 'á')
        .replace(/&iacute;/g, 'í')
        .replace(/&oacute;/g, 'ó')
        .replace(/&uacute;/g, 'ú')
        .replace(/&ntilde;/g, 'ñ');
}

async function fetchDadJoke() {
    try {
        const res = await fetch(CHAT_API.DAD_JOKE, {
            headers: {
                'Accept': 'application/json',
                'User-Agent': HTTP_USER_AGENTS.THE_LINES_BOT
            }
        });
        if (res.ok) {
            const data = await res.json();
            if (data.joke) return data.joke;
        }
    } catch {}
    return BACKUP_JOKES[Math.floor(Math.random() * BACKUP_JOKES.length)];
}

async function fetchRandomFact() {
    try {
        const res = await fetch(CHAT_API.RANDOM_FACT);
        if (res.ok) {
            const data = await res.json();
            if (data.text) return data.text;
        }
    } catch {}
    return BACKUP_FACTS[Math.floor(Math.random() * BACKUP_FACTS.length)];
}

async function fetchTriviaQuestion() {
    try {
        const res = await fetch(CHAT_API.TRIVIA);
        if (res.ok) {
            const data = await res.json();
            if (data.results && data.results.length > 0) {
                const item = data.results[0];
                const question = decodeHtmlEntities(item.question);
                const correct = decodeHtmlEntities(item.correct_answer);
                const incorrect = item.incorrect_answers.map(decodeHtmlEntities);
                const allAnswers = [...incorrect, correct].sort(() => Math.random() - 0.5);
                return {
                    question,
                    category: decodeHtmlEntities(item.category),
                    difficulty: item.difficulty,
                    correct,
                    answers: allAnswers
                };
            }
        }
    } catch {}

    return {
        question: "What is the standard concert pitch frequency for the note A above middle C (A4)?",
        category: "Music & Audio",
        difficulty: "easy",
        correct: "440 Hz",
        answers: ["432 Hz", "440 Hz", "448 Hz", "528 Hz"].sort(() => Math.random() - 0.5)
    };
}

module.exports = {
    decodeHtmlEntities,
    fetchDadJoke,
    fetchRandomFact,
    fetchTriviaQuestion
};
