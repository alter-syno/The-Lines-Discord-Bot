const {
    EmbedBuilder,
    ButtonBuilder,
    ButtonStyle,
    deferPublic,
    safeReply,
    safeUpdate,
    GENERAL_CHAT_ID,
    WOULD_YOU_RATHER,
    CREATOR_QUOTES,
    EIGHT_BALL_ANSWERS,
    activeTrivia,
    activeWyr
} = require('./GeneralChatConstants');
const { fetchDadJoke, fetchRandomFact, fetchTriviaQuestion } = require('./GeneralChatHelpers');
const {
    buildJokeView,
    buildFactView,
    buildTriviaView,
    buildWyrView,
    buildRpsPromptView,
    buildVibeView,
    buildInteractiveHubView
} = require('./GeneralChatViewBuilders');

function setupGeneralChat(client) {
    client.on('messageCreate', async (message) => {
        if (message.author.bot || !message.guild) return;
        if (message.channelId !== GENERAL_CHAT_ID) return;

        const content = message.content.trim();
        const lower = content.toLowerCase();

        if (
            lower.includes('who are you') ||
            lower.includes('who r u') ||
            lower.includes('who are u') ||
            lower.includes('who you') ||
            lower.includes('who made you') ||
            lower.includes('who created you') ||
            lower.includes('who built you') ||
            lower.includes('what are you') ||
            lower.includes('botinfo') ||
            lower.includes('whoareyou')
        ) {
            return;
        }

        const cleanWithoutMentions = lower
            .replace(/<@!?[^>]+>/g, '')
            .replace(/@the\s*lines/g, '')
            .replace(/@bot/g, '')
            .trim();

        const isMentionAlone = Boolean(
            ((client.user && message.mentions.has(client.user.id) && !message.mentions.everyone) ||
             lower === '@the lines' ||
             lower === '@thelines' ||
             lower === '@bot') &&
            cleanWithoutMentions === ''
        );

        const isHubTrigger =
            isMentionAlone ||
            lower === '/' ||
            lower === '/bot' ||
            lower === '!bot' ||
            lower === '/fun' ||
            lower === '!fun' ||
            lower === '/games' ||
            lower === '!games' ||
            lower === '/help' ||
            lower === '!help' ||
            lower === '/menu' ||
            lower === '!menu';

        if (isHubTrigger) {
            if (lower === '/') {
                await message.delete().catch(() => {});
            }

            const greetings = [
                `Yo <@${message.author.id}>! Tuning in from the console. What's the move today?`,
                `Hey <@${message.author.id}>! I was just adjusting the EQ. Ready for some fun?`,
                `Vibes detected! What can I entertain you with today, <@${message.author.id}>?`,
                `You rang? Let's get some entertainment rolling in general!`
            ];
            const greeting = greetings[Math.floor(Math.random() * greetings.length)];

            const hub = buildInteractiveHubView();
            return message.channel.send({
                content: greeting,
                embeds: hub.embeds,
                components: hub.components
            }).catch(() => {});
        }

        if (lower === '!joke' || lower === '/joke') {
            const joke = await fetchDadJoke();
            const view = buildJokeView(joke);
            return message.reply(view).catch(() => {});
        }

        if (lower === '!fact' || lower === '/fact') {
            const fact = await fetchRandomFact();
            const view = buildFactView(fact);
            return message.reply(view).catch(() => {});
        }

        if (lower === '!trivia' || lower === '/trivia') {
            const trivia = await fetchTriviaQuestion();
            const view = buildTriviaView(trivia);
            const sent = await message.reply(view).catch(() => null);
            if (sent) {
                activeTrivia.set(sent.id, {
                    correctAnswer: trivia.correct,
                    allAnswers: trivia.answers,
                    question: trivia.question,
                    answered: false
                });
            }
            return;
        }

        if (lower === '!wyr' || lower === '/wyr') {
            const item = WOULD_YOU_RATHER[Math.floor(Math.random() * WOULD_YOU_RATHER.length)];
            const session = {
                optionA: item.a,
                optionB: item.b,
                votesA: new Set(),
                votesB: new Set()
            };
            const view = buildWyrView(session);
            const sent = await message.reply(view).catch(() => null);
            if (sent) {
                activeWyr.set(sent.id, session);
            }
            return;
        }

        if (lower.startsWith('!vibe') || lower.startsWith('/vibe')) {
            const targetUser = message.mentions.users.first() || message.author;
            const view = buildVibeView(targetUser);
            return message.reply(view).catch(() => {});
        }

        if (lower.startsWith('!8ball') || lower.startsWith('/8ball')) {
            const question = content.replace(/^(!8ball|\/8ball)/i, '').trim();
            if (!question) {
                return message.reply('🔮 Please ask a question! Example: `!8ball will my next track be a hit?`').catch(() => {});
            }

            const answer = EIGHT_BALL_ANSWERS[Math.floor(Math.random() * EIGHT_BALL_ANSWERS.length)];
            const embed = new EmbedBuilder()
                .setColor(0x2b2d31)
                .setTitle('🔮 Magic 8-Ball')
                .addFields(
                    { name: '❓ Question', value: `*${question}*` },
                    { name: '🎱 Fortune', value: `**${answer}**` }
                )
                .setFooter({ text: `Asked by ${message.author.username}` })
                .setTimestamp();

            return message.reply({ embeds: [embed] }).catch(() => {});
        }

        if (lower === '!rps' || lower === '/rps') {
            const view = buildRpsPromptView(message.author.id);
            return message.reply(view).catch(() => {});
        }

        if (lower === '!quote' || lower === '/quote') {
            const item = CREATOR_QUOTES[Math.floor(Math.random() * CREATOR_QUOTES.length)];
            const embed = new EmbedBuilder()
                .setColor(0x2b2d31)
                .setTitle('✨ Words of Inspiration')
                .setDescription(`> *" ${item.quote} "*\n\n— **${item.author}**`)
                .setFooter({ text: 'The Lines • Daily Wisdom' });
            return message.reply({ embeds: [embed] }).catch(() => {});
        }

        if (lower === 'good bot') {
            await message.react('❤️').catch(() => {});
            return message.reply('Appreciate you fam! Keep creating greatness 🎧').catch(() => {});
        }
    });

    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isButton()) return;
        const { customId, user } = interaction;

        if (customId === 'gen_btn_joke' || customId === 'gen_btn_another_joke') {
            await deferPublic(interaction);
            const joke = await fetchDadJoke();
            const view = buildJokeView(joke);
            return interaction.editReply(view);
        }

        if (customId === 'gen_btn_fact' || customId === 'gen_btn_another_fact') {
            await deferPublic(interaction);
            const fact = await fetchRandomFact();
            const view = buildFactView(fact);
            return interaction.editReply(view);
        }

        if (customId === 'gen_btn_trivia') {
            await deferPublic(interaction);
            const trivia = await fetchTriviaQuestion();
            const view = buildTriviaView(trivia);
            const reply = await interaction.editReply(view);
            if (reply) {
                activeTrivia.set(reply.id, {
                    correctAnswer: trivia.correct,
                    allAnswers: trivia.answers,
                    question: trivia.question,
                    answered: false
                });
            }
            return;
        }

        if (customId === 'gen_btn_wyr' || customId === 'gen_wyr_new') {
            const item = WOULD_YOU_RATHER[Math.floor(Math.random() * WOULD_YOU_RATHER.length)];
            const session = {
                optionA: item.a,
                optionB: item.b,
                votesA: new Set(),
                votesB: new Set()
            };
            const view = buildWyrView(session);

            if (customId === 'gen_wyr_new') {
                activeWyr.set(interaction.message.id, session);
                return safeUpdate(interaction, view);
            } else {
                await deferPublic(interaction);
                const sent = await interaction.editReply(view);
                if (sent) activeWyr.set(sent.id, session);
                return;
            }
        }

        if (customId === 'gen_btn_hub_vibe') {
            const view = buildVibeView(user);
            return safeReply(interaction, view);
        }

        if (customId === 'gen_btn_hub_rps') {
            const view = buildRpsPromptView(user.id);
            return safeReply(interaction, view);
        }

        if (customId === 'gen_btn_hub_quote') {
            const item = CREATOR_QUOTES[Math.floor(Math.random() * CREATOR_QUOTES.length)];
            const embed = new EmbedBuilder()
                .setColor(0x2b2d31)
                .setTitle('✨ Words of Inspiration')
                .setDescription(`> *" ${item.quote} "*\n\n— **${item.author}**`)
                .setFooter({ text: 'The Lines • Daily Wisdom' });
            return safeReply(interaction, { embeds: [embed] });
        }

        if (customId.startsWith('gen_trivia_ans_')) {
            const session = activeTrivia.get(interaction.message.id);
            if (!session) {
                return safeReply(interaction, {
                    content: '⏱️ This trivia session has already ended or expired!',
                    ephemeral: true
                });
            }

            const chosenIdx = parseInt(customId.replace('gen_trivia_ans_', ''), 10);
            const chosenAnswer = session.allAnswers[chosenIdx];
            const isCorrect = chosenAnswer === session.correctAnswer;

            if (isCorrect) {
                session.answered = true;
                activeTrivia.delete(interaction.message.id);

                const updatedRows = interaction.message.components.map(row => {
                    return new ActionRowBuilder().addComponents(
                        row.components.map(c => ButtonBuilder.from(c).setDisabled(true))
                    );
                });

                const embed = EmbedBuilder.from(interaction.message.embeds[0])
                    .setColor(0x57f287)
                    .setTitle('🎉 We Have a Winner!')
                    .setDescription(
                        `**${session.question}**\n\n` +
                        `✅ **Correct Answer:** \`${session.correctAnswer}\`\n\n` +
                        `🏆 Crowned Champion: <@${user.id}> got it right!`
                    );

                return safeUpdate(interaction, {
                    embeds: [embed],
                    components: updatedRows
                });
            } else {
                return safeReply(interaction, {
                    content: `❌ **${chosenAnswer}** is incorrect! Try again or let someone else guess.`,
                    ephemeral: true
                });
            }
        }

        if (customId === 'gen_wyr_vote_a' || customId === 'gen_wyr_vote_b') {
            const session = activeWyr.get(interaction.message.id);
            if (!session) {
                return safeReply(interaction, {
                    content: '⚠️ This poll has expired. Generate a new one with `!wyr`!',
                    ephemeral: true
                });
            }

            session.votesA.delete(user.id);
            session.votesB.delete(user.id);

            if (customId === 'gen_wyr_vote_a') {
                session.votesA.add(user.id);
            } else {
                session.votesB.add(user.id);
            }

            const updatedView = buildWyrView(session);
            return safeUpdate(interaction, updatedView);
        }

        if (customId.startsWith('gen_rps_')) {
            const parts = customId.split('_');
            const userChoice = parts[2];
            const initiatingUserId = parts[3];

            if (user.id !== initiatingUserId) {
                return safeReply(interaction, {
                    content: '❌ Start your own game by typing `!rps`!',
                    ephemeral: true
                });
            }

            const choices = ['rock', 'paper', 'scissors'];
            const botChoice = choices[Math.floor(Math.random() * choices.length)];

            const emojis = {
                rock: '🪨 Rock',
                paper: '📄 Paper',
                scissors: '✂️ Scissors'
            };

            let outcome;
            let color;
            if (userChoice === botChoice) {
                outcome = "🤝 It's a tie! Great minds think alike.";
                color = 0xfee75c;
            } else if (
                (userChoice === 'rock' && botChoice === 'scissors') ||
                (userChoice === 'paper' && botChoice === 'rock') ||
                (userChoice === 'scissors' && botChoice === 'paper')
            ) {
                outcome = `🎉 **${user.username} wins!** You completely outplayed the bot.`;
                color = 0x57f287;
            } else {
                outcome = `🤖 **Bot wins!** Better luck next round!`;
                color = 0xed4245;
            }

            const resultEmbed = new EmbedBuilder()
                .setColor(color)
                .setTitle('✊ Rock, Paper, Scissors — Result')
                .addFields(
                    { name: `👤 ${user.username}'s Pick`, value: emojis[userChoice], inline: true },
                    { name: `🤖 Bot's Pick`, value: emojis[botChoice], inline: true },
                    { name: '🏆 Outcome', value: outcome, inline: false }
                )
                .setFooter({ text: 'Type !rps to challenge again!' });

            return safeUpdate(interaction, {
                embeds: [resultEmbed],
                components: []
            });
        }

        if (customId.startsWith('gen_btn_revibe_')) {
            const targetId = customId.replace('gen_btn_revibe_', '');
            if (user.id !== targetId) {
                return safeReply(interaction, {
                    content: '🔮 Check your own vibe by typing `!vibe`!',
                    ephemeral: true
                });
            }
            const view = buildVibeView(user);
            return safeUpdate(interaction, view);
        }
    });
}

module.exports = {
    setupGeneralChat
};
