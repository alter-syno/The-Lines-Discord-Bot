const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require('./GeneralChatConstants');

function buildJokeView(joke) {
    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('😂 Joke of the Moment')
        .setDescription(`> *"${joke}"*`)
        .setFooter({ text: 'The Lines • Comedy Corner' })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('gen_btn_another_joke')
            .setLabel('Another Joke')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🔁'),
        new ButtonBuilder()
            .setCustomId('gen_btn_fact')
            .setLabel('Random Fact')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('💡')
    );

    return { embeds: [embed], components: [row] };
}

function buildFactView(fact) {
    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('💡 Did You Know?')
        .setDescription(`> **${fact}**`)
        .setFooter({ text: 'The Lines • Fun Knowledge' })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('gen_btn_another_fact')
            .setLabel('Another Fact')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🔁'),
        new ButtonBuilder()
            .setCustomId('gen_btn_trivia')
            .setLabel('Play Trivia')
            .setStyle(ButtonStyle.Success)
            .setEmoji('🎲')
    );

    return { embeds: [embed], components: [row] };
}

function buildTriviaView(trivia) {
    const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('🎲 Live Trivia Challenge!')
        .setDescription(
            `**${trivia.question}**\n\n` +
            `📂 **Category:** \`${trivia.category}\` • ⚡ **Difficulty:** \`${trivia.difficulty.toUpperCase()}\`\n\n` +
            `*Click an option below to answer:*`
        )
        .setFooter({ text: 'First person to answer correctly wins bragging rights!' });

    const buttons = trivia.answers.map((ans, idx) => {
        const letters = ['A', 'B', 'C', 'D'];
        return new ButtonBuilder()
            .setCustomId(`gen_trivia_ans_${idx}`)
            .setLabel(`${letters[idx]}. ${ans.length > 70 ? ans.slice(0, 67) + '...' : ans}`)
            .setStyle(ButtonStyle.Secondary);
    });

    const row = new ActionRowBuilder().addComponents(buttons);
    return { embeds: [embed], components: [row] };
}

function buildWyrView(session) {
    const totalVotes = session.votesA.size + session.votesB.size;
    const pctA = totalVotes === 0 ? 0 : Math.round((session.votesA.size / totalVotes) * 100);
    const pctB = totalVotes === 0 ? 0 : Math.round((session.votesB.size / totalVotes) * 100);

    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('🤔 Would You Rather?')
        .setDescription(
            `**Option 1:**\n> 🅰️ **${session.optionA}**\n*Votes: ${session.votesA.size} (${pctA}%)*\n\n` +
            `**Option 2:**\n> 🅱️ **${session.optionB}**\n*Votes: ${session.votesB.size} (${pctB}%)*\n\n` +
            `*Click below to cast your vote! (Total votes: ${totalVotes})*`
        )
        .setFooter({ text: 'The Lines • Dilemma Arena' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('gen_wyr_vote_a')
            .setLabel('Option 1')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🅰️'),
        new ButtonBuilder()
            .setCustomId('gen_wyr_vote_b')
            .setLabel('Option 2')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🅱️'),
        new ButtonBuilder()
            .setCustomId('gen_wyr_new')
            .setLabel('Next Dilemma')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🔁')
    );

    return { embeds: [embed], components: [row] };
}

function buildRpsPromptView(userId) {
    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('✊ Rock, Paper, Scissors!')
        .setDescription(`<@${userId}>, pick your weapon against the bot!`)
        .setFooter({ text: 'May the odds be in your favor.' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`gen_rps_rock_${userId}`)
            .setLabel('Rock')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🪨'),
        new ButtonBuilder()
            .setCustomId(`gen_rps_paper_${userId}`)
            .setLabel('Paper')
            .setStyle(ButtonStyle.Success)
            .setEmoji('📄'),
        new ButtonBuilder()
            .setCustomId(`gen_rps_scissors_${userId}`)
            .setLabel('Scissors')
            .setStyle(ButtonStyle.Danger)
            .setEmoji('✂️')
    );

    return { embeds: [embed], components: [row] };
}

function buildVibeView(user) {
    const percentage = Math.floor(Math.random() * 101);
    let vibeTitle = '✨ Sublime Vibes';
    let vibeComment = 'Pure immaculate energy. Everything you touch turns into a banger.';

    if (percentage < 25) {
        vibeTitle = '😴 Low Battery / Needs Coffee';
        vibeComment = 'Looks like your frequency is out of phase. Time to take a break and recharge.';
    } else if (percentage < 60) {
        vibeTitle = '🎧 Chill & Grounded';
        vibeComment = 'Smooth low-end frequencies. Cruising through the day with steady rhythm.';
    } else if (percentage < 85) {
        vibeTitle = '🔥 Highly Inspired';
        vibeComment = 'The melody is in your head and the workflow is flowing. Great vibes today!';
    }

    const embed = new EmbedBuilder()
        .setColor(percentage >= 60 ? 0x57f287 : (percentage >= 25 ? 0xfee75c : 0xed4245))
        .setTitle(`🔮 Vibe Check for ${user.username}`)
        .setDescription(
            `### Rating: **${percentage}%**\n` +
            `**Status:** ${vibeTitle}\n\n` +
            `> "${vibeComment}"`
        )
        .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 128 }))
        .setFooter({ text: 'The Lines • Daily Aura Scanner' })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`gen_btn_revibe_${user.id}`)
            .setLabel('Reroll Vibe')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🔄'),
        new ButtonBuilder()
            .setCustomId('gen_btn_joke')
            .setLabel('Tell Me a Joke')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('😂')
    );

    return { embeds: [embed], components: [row] };
}

function buildInteractiveHubView() {
    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('🎮 The Lines • Entertainment & Fun Hub')
        .setDescription(
            `Welcome to **General Chat**! The bot has interactive games, witty banter, and trivia ready to keep things lively.\n\n` +
            `**Quick Activities:**\n` +
            `• 🎲 **Trivia**: Test your knowledge across music, pop culture, and science.\n` +
            `• 🤔 **Would You Rather**: Vote on dilemmas with live community poll counts.\n` +
            `• ✊ **Rock Paper Scissors**: Challenge the bot to a classic duel.\n` +
            `• 🔮 **Vibe Check**: Check your daily vibe percentage.\n` +
            `• 😂 **Jokes & Facts**: Fresh jokes & mind-blowing useless facts.\n\n` +
            `*Use the buttons below or type prefixes like \`/\`, \`/fun\`, \`/joke\`, \`/fact\`, \`/trivia\`, \`/wyr\`, \`/rps\`, \`/8ball\`, \`/vibe\`, \`/quote\`.*`
        )
        .setFooter({ text: 'The Lines • Never a Dull Moment' });

    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('gen_btn_trivia')
            .setLabel('Trivia')
            .setStyle(ButtonStyle.Success)
            .setEmoji('🎲'),
        new ButtonBuilder()
            .setCustomId('gen_btn_wyr')
            .setLabel('Would You Rather')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🤔'),
        new ButtonBuilder()
            .setCustomId('gen_btn_joke')
            .setLabel('Joke')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('😂'),
        new ButtonBuilder()
            .setCustomId('gen_btn_fact')
            .setLabel('Fact')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('💡')
    );

    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('gen_btn_hub_vibe')
            .setLabel('Vibe Check')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🔮'),
        new ButtonBuilder()
            .setCustomId('gen_btn_hub_rps')
            .setLabel('Rock Paper Scissors')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('✊'),
        new ButtonBuilder()
            .setCustomId('gen_btn_hub_quote')
            .setLabel('Inspiration Quote')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('✨')
    );

    return { embeds: [embed], components: [row1, row2] };
}

module.exports = {
    buildJokeView,
    buildFactView,
    buildTriviaView,
    buildWyrView,
    buildRpsPromptView,
    buildVibeView,
    buildInteractiveHubView
};
