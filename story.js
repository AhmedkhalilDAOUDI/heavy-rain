// The whole script. Nothing in here touches the screen: it only calls the g.* functions in game.js,
// which is how test.js can play it thousands of times without a browser.
//
//   g.n(text, eye)            the narrator. `eye` is the extra line shown when her eye is open (second viewing)
//   g.say(who, text, eye)     a character speaks
//   g.choose(options)         waits for the player, returns the option's id
//   g.timed(seconds, options) same, but returns 'late' if the time runs out
//
// Options: t = text, k = 'truth' | 'lie' | 'silent' (leave out if it is neither),
//          un = the truth being withheld, as shown on the last page; set = flag to remember; note = something noticed
const Story = (() => {
  const V = 'VICENT', L = 'LISA', OLD = 'OLD WOMAN', MAN = 'THE MAN IN THE HAT';

  const chapters = [
    { id: 'magpie', title: 'The Magpie', async run(g) {
      g.scene('black'); g.music(null); g.rain(null, true);
      await g.n('It was a Friday night, in a small city somewhere around London, and it had been raining for a month.', 'A month to the day. I was counting.');
      await g.n('There’s a bar there called the Magpie. Few people go in. Fewer on a night like that.');
      g.sfx('door'); g.scene('door'); g.shake(0.6);
      await g.wait(900);
      await g.n('Then the front door flew open and a man came in with the weather.');
      await g.n('Long hair. Clothed in black. Some fancy old glasses, tinted dark, at ten o’clock at night.', 'I chose those frames. He wears them now so that nobody asks about me.');
      g.lightning(); g.sfx('thunder');
      await g.n('You could feel him from across the room. The chill came in with him, and it stayed after the door had closed.', 'That was me as well.');
      await g.n('His name was Vicent.');
      g.scene('room'); g.music('bar');
      await g.n('He sat down at the counter and coughed into his sleeve. A month of wet coats will do that.');
      const drink = await g.choose([
        { id: 'whisky', t: '“Whisky.”' },
        { id: 'strong', t: '“Whatever’s strongest.”' },
        { id: 'cough', t: '“Something for this cough.”' },
      ]);
      if (drink === 'cough') await g.n('He was given a whisky. In the Magpie that is what they have for a cough. He put a small brown bottle back in his pocket.');
      else await g.n('It came in a glass that was nearly clean. He moved a small brown bottle of cough syrup from one pocket to the other and picked it up.');
      g.sfx('glassdown');
      await g.n('As soon as his lips touched the glass, the few people in there began to notice something different about him. I’d rather say something suspiciously weird.', 'I do say “I” a lot, for somebody who isn’t there.');
      g.sfx('lights');
      await g.say(OLD, '“You’re the man on the TV!”');
      await g.n('She was ninety if she was a day, and she shouted it like a winning number.');
      const look = await g.choose([
        { id: 'toast', t: 'Raise the glass to her.' },
        { id: 'stare', t: 'Look at nobody.' },
        { id: 'tv', t: '“You should change the channel.”' },
      ]);
      await g.n({ toast: 'He raised his glass to her. She raised hers back. It was the friendliest thing that happened to him all month.',
        stare: 'He studied the bottom of his glass as if it had the football on. The looks got longer.',
        tv: '“I like this channel,” she said, and turned it up.' }[look]);
      await g.n('She was right, though. There he was above the bar, between the weather and the weather. There was a bounty on his head.', 'My father paid for that. He’d sold the boat.');
    } },

    { id: 'talk', title: 'A Familiar Face', async run(g) {
      g.scene('room', { cut: true }); g.music('bar'); g.rain(null, true);
      await g.n('There was a barmaid working that night. Lisa couldn’t take her eyes off him.');
      await g.n('She was the kind of woman who loved mysteries, and one had just sat down and started dripping on her counter. So she took the first chance that came.');
      g.scene('talk', { smile: 1, glasses: true, syrup: true });
      await g.say(L, '“Excuse me, sir, but your face is very familiar to me. Are you a singer? Because I’m sure I’ve seen you somewhere on the TV.”', 'She has. Just not on the TV.');
      await g.n('She said it with a big smile. Vicent looked up.');
      g.sfx('heart'); await g.wait(900);
      await g.n('He took a little longer to answer than the question needed.', 'There. That’s the moment. Watch his hand on the glass.');
      await g.n('She was the most beautiful woman he had seen since his fiancée died.', 'Since a little before that, if we’re being exact.');
      const name = await g.choose([
        { id: 'run', k: 'truth', t: '“My name is Vicent. I’m a runaway.”', un: '“I’m the man they’re looking for.”' },
        { id: 'face', k: 'lie', t: '“I just have that kind of face.”' },
        { id: 'closer', k: 'silent', t: '“Look closer.”' },
      ]);
      if (name === 'run') await g.say(L, '“Oh?! So I was right. You’re the man they raised the bounty on yesterday.”');
      if (name === 'face') { await g.say(L, '“Do you? Because there’s another one just like it over your head, with a price under it.”'); await g.say(V, '“...Vicent.”'); }
      if (name === 'closer') { await g.n('She did. She leaned right over the counter and looked, and for a second he stopped breathing.'); await g.say(L, '“No. Almost had it.” She pointed up at the screen. “Oh. You’re him. You’re Vicent.”', 'She was so close. I nearly shouted.'); }
      await g.n('She whispered it, so only the two of them could hear.');
      await g.say(L, '“Nice to meet you, Vicent. I’m Lisa.”', 'She’d told him that once already.');
      await g.n('He said her name back to her quietly, like a man checking his pockets.');
      if (g.s.lies) await g.n('Outside, the rain got heavier.', 'Every time he lies. He has never once noticed.');
      else if (g.s.truths) await g.n('Outside, the rain eased off a little.', 'It does that when he’s honest. It’s never had the chance to stop.');

      await g.say(L, '“You’ll have to forgive me if I ask you again in ten minutes. I’m terrible with faces. Names as well. People are always telling me we’ve met.”');
      await g.say(L, '“So what brings you here? Nobody comes here. They get lost on the way to London.”');
      const why = await g.choose([
        { id: 'rain', t: '“The rain. I’m stuck until it stops.”' },
        { id: 'biz', k: 'lie', t: '“Business.”' },
        { id: 'before', k: 'truth', t: '“I’ve been here before.”', un: '“I’ve been here before.”', set: 'before' },
      ]);
      if (why === 'rain') await g.say(L, '“Then you’ll be here for good. It hasn’t stopped in a month. The man on the forecast has started apologising.”', 'It isn’t the forecast man’s fault.');
      if (why === 'biz') await g.say(L, '“In this weather? What are you selling, umbrellas?”');
      if (why === 'before') { await g.say(L, '“When? I’d remember you.”'); await g.say(V, '“A while ago.”'); await g.n('He could have said something there. There was plenty of room for it.', 'I held my breath, for what it’s worth.'); }

      await g.say(L, '“Are you going to take those off? It’s dark out, and you’re indoors.”');
      const specs = await g.choose([
        { id: 'match', k: 'truth', t: '“My eyes don’t match.”', un: '“One of my eyes isn’t mine.”', set: 'match' },
        { id: 'light', k: 'lie', t: '“The light hurts.”' },
        { id: 'you', k: 'silent', t: '“You first.”' },
      ]);
      if (specs === 'match') { await g.say(L, '“Like a cat’s? I knew a cat like that. Lovely thing. Bit everybody.”'); await g.n('He touched the left side of the frame, the way you’d check on something asleep.', 'I wasn’t asleep.'); }
      if (specs === 'light') await g.say(L, '“There’s one bulb in here and it’s older than she is.” She nodded at the old woman, who was asleep with her mouth open.');
      if (specs === 'you') { await g.say(L, '“I’m not wearing any.”'); await g.say(V, '“Then we’ve a problem.”'); await g.n('She laughed. He was good at that. He had always been good at that.', 'It’s the same joke. He used it on me.'); }

      await g.say(L, '“What did you do, then? They only said the amount.”');
      const crime = await g.choose([
        { id: 'given', k: 'truth', t: '“I took something that was given to me.”', un: '“Her father wants back what I took.”', set: 'given' },
        { id: 'wrong', k: 'lie', t: '“They’ve got the wrong man.”' },
        { id: 'matter', k: 'silent', t: '“Does it matter?”' },
      ]);
      if (crime === 'given') { await g.say(L, '“That isn’t stealing.”'); await g.say(V, '“Her father thinks it is.”'); await g.n('Her. She heard it, and she put it away for later.'); }
      if (crime === 'wrong') await g.say(L, '“That’s what the right man would say.”');
      if (crime === 'matter') await g.say(L, '“It does to somebody. That’s a lot of money for something that doesn’t matter.”', 'Papa always did overpay.');

      await g.n('There was a pale band on his finger where a ring had been. Lisa had been a barmaid for six years. She looked there before she looked at faces.');
      await g.say(L, '“And is there someone?”', 'She asked him that the first time, too.');
      const someone = await g.choose([
        { id: 'died', k: 'truth', t: '“There was. She died a month ago.”', un: '“My fiancée died a month ago.”', set: 'fiancee' },
        { id: 'noone', k: 'lie', t: '“No one.”', set: 'noone' },
        { id: 'ring', k: 'silent', t: 'Put the hand in his pocket.' },
      ]);
      if (someone === 'died') { g.art({ smile: 0 }); await g.say(L, '“Oh. I’m sorry. I talk too much, I always—”'); await g.say(V, '“She did too. I miss it.”', 'Do you.'); g.art({ smile: 1 }); }
      if (someone === 'noone') { g.sfx('lights'); g.lightning(); await g.wait(500); await g.n('The lights went out, just for a second, and came back.', 'That was me.'); await g.say(L, '“Old wiring,” she said. “It does that.”'); }
      if (someone === 'ring') { await g.say(L, '“That’s an answer.”'); await g.n('It was. She poured him another and didn’t charge for it.'); }

      await g.say(L, '“My turn’s over. Ask me something.”');
      const ask = await g.choose([
        { id: 'leave', t: '“Did you ever want to leave?”' },
        { id: 'night', t: '“Why do you work nights?”' },
        { id: 'heart', t: '“Did anyone ever break your heart?”' },
      ]);
      if (ask === 'leave') { await g.say(L, '“Every time it rains.” She looked at the window. “So lately, I’ve been packed for a month.”'); }
      if (ask === 'night') { await g.say(L, '“Better stories. In the daytime people come in and tell you about their knees.”'); }
      if (ask === 'heart') { await g.say(L, '“There was a man last month. Bought me a drink and made me feel like the only person in the room. Then he never came back.”'); await g.say(L, '“That isn’t heartbreak, though. That’s just a Friday.”', 'It was a Friday.'); await g.n('Vicent finished his drink in one go.'); }

      await g.n('They went on like that for a while. The city, the weather, the boring stuff people start with. Somehow they got comfortable, the one with the other.');
      await g.say(V, '“Aren’t you afraid of me?”');
      await g.say(L, '“No. I’ve no reason to be.” She was still smiling. “Should I be?”');
      await g.choose([
        { id: 'yes', k: 'truth', t: '“Yes.”', un: '“You should be afraid of me.”', set: 'warned' },
        { id: 'no', k: 'lie', t: '“Never.”' },
        { id: 'quiet', k: 'silent', t: 'Say nothing.' },
      ]);
      await g.n('She opened her mouth to answer him.', 'I would love to know what she was going to say.');
      g.music(null, 0.3); g.sfx('farshot'); g.shake(0.3); g.art({ smile: 0 });
      await g.wait(1300);
      await g.n('Gunshots. Outside, and then not outside.');
    } },

    { id: 'five', title: 'Five Men', ownCard: true, async run(g) {
      g.scene('talk', { smile: 0, glasses: true, syrup: true, cut: true }); g.music(null); g.rain(null, true);
      await g.n('Bounty hunters. Vicent guessed it before the window went.');
      g.sfx('glass'); g.sfx('shot'); g.shake(1);
      await g.n('One or two of the unlucky ones by the window got hurt. The old woman was under a table before anybody. You don’t get to ninety by being slow.');
      const hand = await g.timed(6, [
        { id: 'safe', t: 'Take her hand. “You are safe with me.”', set: 'promise' },
        { id: 'down', t: '“Get down.”' },
        { id: 'door', t: 'Watch the door.' },
      ]);
      if (hand === 'safe') await g.n('Lisa was panicking until she felt his warm hand on hers. Vicent wasn’t the kind of man to say such words to women. That’s what he’d have told you, anyway.', 'He said them to me in a car park in October. Word for word.');
      if (hand === 'down') await g.n('He said it kindly. She didn’t get down. She wasn’t the type.');
      if (hand === 'door' || hand === 'late') await g.n('He watched the door. She reached for his hand herself, and found it warm.');
      g.sfx('door'); g.sfx('hit'); g.scene('break', { cut: true }); g.shake(1);
      await g.wait(500);
      await g.n('Five tough men broke down the door, shouting in a language nobody there understood but Vicent.', '“Mind the eye,” they were saying. “The old man wants the eye.”');
      await g.n('It had taken him a year of Sunday lunches to learn it.', 'My mother’s soup. My father correcting his verbs.');
      g.sfx('shot'); g.sfx('glass'); g.shake(0.8);
      await g.n('One of them shot the drink out of his hand.');
      await g.say(MAN, '“We found ya, Vicent the silver eye!”');
      await g.n('He wasn’t the type of man to get irritated easily. But he had paid for that drink.');
      await g.card('Five men');

      g.music('fight', 0.4);
      g.scene('chair', { num: 5, hold: true, cut: true });
      await g.n('He didn’t want to kill anybody. The first one came at him.');
      const one = await g.timed(5, [
        { id: 'chair', t: 'Pick up a chair.' },
        { id: 'stool', t: 'Kick a stool into his knees.' },
        { id: 'punch', t: 'Let him swing first.' },
      ]);
      g.scene('chair', { num: 5, hold: false, cut: true }); g.sfx('hit'); g.shake(0.8);
      await g.n({ chair: 'He broke the chair over him. Then he broke what was left of the chair over him.',
        stool: 'The stool took his knees, and the chair took everything else.',
        punch: 'He took the punch, nodded as though it were a fair point, and picked up a chair.',
        late: 'He thought about it too long and got hit in the mouth. Then he picked up a chair.' }[one]);
      await g.n('First man down. Vicent wasn’t tired at all. He was smiling. You could feel him enjoying it.');

      const two = await g.timed(4.5, [
        { id: 'swing', t: 'Swing at the one on the left.' },
        { id: 'turn', t: 'Turn round.' },
        { id: 'duck', t: 'Duck.' },
      ]);
      g.sfx('knife'); g.scene('knife', { num: 4, cut: true }); g.shake(0.5);
      await g.n({ swing: 'He swung left. The gun was on the right, a foot from the back of his head. Then it wasn’t.',
        turn: 'He turned round into the barrel of a gun, and watched the man holding it change his mind about standing up.',
        duck: 'He ducked. It wouldn’t have helped. The gun behind him followed him down, and then dropped on the floor.',
        late: 'He never saw the one behind him, with the gun a foot from his head. Somebody else did.' }[two]);
      await g.n('Lisa had put a kitchen knife in him.');
      await g.say(V, '“What the hell is a kitchen knife doing in a bar?!”');
      await g.say(L, '“‘Thanks for saving my ass’ wouldn’t hurt anybody!”');
      const thanks = await g.timed(6, [
        { id: 'thanks', t: '“Thanks for saving my ass.”' },
        { id: 'mad', t: '“You’re insane.”' },
        { id: 'again', t: '“Have you got another one?”' },
      ]);
      await g.say(L, { thanks: '“You’re welcome.”', mad: '“You’re the one on the TV.”', again: '“Get your own.”', late: '“Fine. Be like that.”' }[thanks]);
      await g.say(L, '“There are a lot of thieves in this city at night, so I always have it on me. First time I’ve used it, though.” She looked at the blade. “It feels good.”', 'I liked her. I want that on the record. I didn’t want to.');

      g.scene('run', { num: 3, cut: true });
      await g.n('The next one looked at Vicent. Then he looked at Lisa. It was Lisa that did it.');
      const three = await g.timed(5, [
        { id: 'let', t: 'Let him run.' },
        { id: 'throw', t: 'Throw a chair leg after him.' },
        { id: 'wave', t: 'Wave goodbye.' },
      ]);
      await g.n({ let: 'He went out through the hole where the door had been, and as far as I know he is still going.',
        throw: 'It caught him on the ear on his way out. He said sorry.',
        wave: 'The man waved back. Manners are a reflex.',
        late: 'He was gone before anyone had decided anything.' }[three], 'My cousin Niko. He’s a baker now, in Leeds. He says he’s happier.');

      g.music(null, 0.2); g.scene('guns', { num: 2, cut: true }); g.sfx('heart');
      await g.n('That left two. The one in the hat, and the one who did what the hat said.');
      await g.n('Vicent took out his gun and pointed it at their boss, and their boss pointed his at Vicent.');
      g.sfx('heart');
      await g.say(MAN, '“She was his only daughter,” he said, in the language nobody else there could speak. “Give it back, and you can go.”');
      const four = await g.timed(8, [
        { id: 'tongue', k: 'truth', t: 'Answer him in her language. “She asked me to.”' },
        { id: 'behind', t: 'Push Lisa behind him.', set: 'behind' },
        { id: 'cock', t: 'Pull back the hammer.' },
      ]);
      g.sfx('heart');
      await g.n({ tongue: 'The man in the hat blinked. It was the accent, I think. It was a good accent. His finger was already moving.',
        behind: 'He put her directly behind him, where it was safe.',
        cock: 'It is a small sound. Everyone in the room heard it.',
        late: 'Nobody moved. Lisa stepped up close behind Vicent, because that was the safest place in the room.' }[four]);
      g.sfx('shot'); g.sfx('glass'); g.lightning(); g.shake(1); g.scene('shatter', { cut: true });
      await g.wait(1700);
      await g.n('One shot. It didn’t hit him. It hit his glasses.');
      g.scene('eyes', { glasses: false });
      await g.wait(1600); g.music('her', 3);
      await g.n('Vicent the silver eye. He had two different eyes, a green one and a grey one.');
      await g.n('The grey one was his fiancée’s.', 'Hello.');
      await g.n('She died in a car, a month ago, after a fight with him. She had left a letter.');
      await g.letter();
      await g.n('She apologised to him. Read it again if you like. She was the one who apologised.', 'I was twenty-six. I thought that’s what love was.');
      await g.n('He knew which woman the letter meant. He had known all night.', 'She was standing right behind him.');
      await g.n('And sadly, the bullet hadn’t only broken his glasses.');
      g.sfx('hit'); g.music(null, 1);
      await g.say(L, '“Oh,” said Lisa, behind him, and sat down on the floor.');

      g.scene('table', { num: 2, hold: true, cut: true });
      const five = await g.timed(5, [
        { id: 'table', t: 'Flip the table. Get her behind it.' },
        { id: 'cover', t: 'Cover her with his own body.' },
        { id: 'fire', t: 'Fire.' },
      ]);
      g.scene('table', { num: 1, hold: false, cut: true }); g.sfx('hit'); g.sfx('shot'); g.shake(0.7);
      await g.n({ table: 'He held her with one arm, and flipped a table with the other, and started shooting over the top of it.',
        cover: 'He put himself between her and them, about ten seconds late. Then he pulled the table over and started shooting.',
        fire: 'He fired before he’d even looked at her. Then he looked at her, and pulled the table over, and kept firing.',
        late: 'He froze. Lisa pulled the table over herself. Then he started shooting.' }[five]);
      g.sfx('shot'); g.shake(0.7); g.art({ num: 0 });
      await g.n('Two shots, with extreme precision. He had never been much of a shot. That night, he didn’t miss.', 'My father taught me on tin cans. I’ve always had the better eye.');
      await g.n('He hadn’t wanted to kill anybody.');
    } },

    { id: 'rain', title: 'Heavy Rain', async run(g) {
      const S = g.s;
      g.scene('street', { pair: true, relic: false, glasses: false }); g.rain(null, false); g.music('rain', 3);
      await g.wait(1500);
      await g.n('He took Lisa outside. She was hurt, badly, and they both knew it. They finished the conversation anyway.');
      g.scene('embrace', { smile: 0, lisaEyes: 1, kiss: false });
      await g.say(V, '“I’ve been held up in this city for a while, because of the rain.”');
      await g.say(L, '“Oh. So as soon as it stops raining, you leave.”');
      await g.say(V, '“I hope the rain never stops.”');
      await g.say(L, '“What..?”');
      await g.say(V, '“If it goes on, I can stay here forever.”');
      g.art({ smile: 1 });
      await g.n('She laughed. It turned into coughing, and the coughing went on for a while.');
      g.art({ smile: 0 });
      await g.say(V, '“It wasn’t meant to be a joke, Lisa.”');
      if (S.flags.promise) { await g.say(L, '“You said I was safe with you.”'); await g.say(V, '“I know what I said.”'); }
      await g.n('She was looking up at him. It was the first time she had seen him without the glasses.');
      await g.say(L, S.flags.match ? '“They really don’t match. I thought you were being charming.” She frowned. “The grey one’s sad. Whose is it?”' : '“Your eyes don’t match,” she said. “The grey one’s sad. Whose is it?”', 'She could see me. Nobody else ever looked.');
      const eye = await g.choose([
        { id: 'dianna', k: 'truth', t: '“Her name was Dianna.”', un: '“This was Dianna’s.”', set: 'dianna' },
        { id: 'glass', k: 'lie', t: '“It’s only glass.”' },
        { id: 'coat', k: 'silent', t: 'Pull his coat around her.' },
      ]);
      if (eye === 'glass') { await g.say(L, '“It’s crying.”'); await g.say(V, '“That’s the rain.”', 'It wasn’t the rain.'); }
      if (eye === 'coat') await g.n('He tucked the coat in under her chin, very carefully, and hoped that she’d forget she’d asked.');
      if (eye === 'dianna') {
        await g.say(L, S.flags.fiancee ? '“The one who died.” She thought about it. “Did you love her?”' : '“Was.” She was quick, even then. “Did you love her?”');
        const love = await g.choose([
          { id: 'other', k: 'truth', t: '“Yes. And I was seeing somebody else.”', un: '“I was seeing somebody else.”', set: 'other' },
          { id: 'more', k: 'lie', t: '“More than anything.”' },
          { id: 'hush', k: 'silent', t: '“Don’t talk. Save your strength.”' },
        ]);
        if (love === 'other') { await g.say(L, '“Did she know?”'); await g.say(V, '“She saw us. The night she died.”'); await g.n('Lisa didn’t say anything to that. The rain filled in.'); }
        if (love === 'more') await g.say(L, '“That’s nice,” said Lisa. She meant it.', 'It’s even true. That’s what I can’t forgive.');
        if (love === 'hush') await g.say(L, '“What for?” said Lisa.');
      }
      g.sfx('heart');
      await g.say(L, '“I do know you from somewhere, you know. It’s been bothering me all night. And it isn’t the TV.”', 'Tell her.');
      const last = await g.choose([
        { id: 'where', k: 'truth', t: 'Tell her from where.', un: '“It was you, Lisa. She saw me with you.”', set: 'met' },
        { id: 'face2', k: 'lie', t: '“I just have that kind of face.”' },
        { id: 'rest', k: 'silent', t: '“Rest now.”' },
      ]);

      if (last === 'where') {
        g.music(null, 3);
        await g.say(V, '“Here. A month ago. The table by the window.”');
        await g.say(V, '“I had my hair tied back. I told you my name was Daniel.”');
        await g.wait(1400); g.sfx('heart');
        await g.say(L, '“Daniel,” said Lisa.');
        await g.n('She said it like a name on somebody else’s post.');
        await g.say(V, S.flags.dianna || S.flags.fiancee ? '“She was across the street. She saw us through the glass.”' : '“I was engaged. Her name was Dianna. She was across the street, and she saw us through the glass, and she got in her car.”');
        if (S.flags.noone) { await g.say(L, '“I asked you if there was someone.”'); await g.say(V, '“You did.”'); await g.say(L, '“You said no one. Tonight as well.” She counted. “That’s twice.”'); }
        else { await g.say(L, '“I asked you, that night. If there was someone.”'); await g.say(V, '“I said no.”'); }
        await g.n('She took her hand out of his. It was slow. She hadn’t much strength left, and she spent it on that.');
        await g.n('Then she looked at the grey eye. Not at him. At the eye.');
        g.sfx('heart');
        await g.say(L, '“Dianna? I didn’t know. I’m so sorry.”');
        await g.wait(1600);
        g.reveal();
        await g.n('I know you didn’t.');
        g.rain(0);
        await g.wait(2600);
        await g.n('And it stopped raining.');
        const end = await g.choose([{ id: 'kiss', t: 'Kiss her.' }, { id: 'hold', t: 'Let her be.' }]);
        if (end === 'kiss') await g.n('He leaned down. She turned her face away, and he got the corner of her cheek, and the last of the rain.');
        else await g.n('He stayed exactly where he was. For once in his life, he didn’t reach for anything.');
        await g.say(L, '“Look,” said Lisa. “It’s stopped. You can leave now.”');
        g.art({ lisaEyes: 0 }); g.sfx('heart');
        await g.wait(2200);
        await g.n('She was dead before he could answer her.');
      } else {
        if (last === 'face2') await g.say(L, S.flags.face ? '“You said that already,” said Lisa.' : '“It’s a nice one,” said Lisa.');
        else await g.n('“In a minute,” said Lisa. She was still looking at him, trying to place it.');
        if (S.flags.other) { await g.say(L, '“Poor Dianna,” said Lisa. “And the other one. Did anybody ever tell her?”'); await g.n('He could hear the rain on the bins.', 'Nobody had.'); }
        else if (S.flags.dianna) { await g.say(L, '“She was lucky, your Dianna. Having somebody miss her like that.”'); await g.n('He let her think so.', 'He let her think so.'); }
        const end = await g.choose([{ id: 'kiss', t: 'Kiss her.', set: 'kiss' }, { id: 'hold', t: 'Hold her hand.' }]);
        if (end === 'kiss') {
          g.art({ kiss: true, lisaEyes: 0 });
          await g.wait(2400);
          await g.n('He took advantage of her being so vulnerable, and kissed her, under that heavy rain.', 'I couldn’t look away. I’d like you to think about that.');
          await g.say(L, '“I’m glad I met you tonight,” said Lisa.');
        } else {
          await g.n('He could have kissed her, and she would have let him. He held her hand.', 'I’ll give him that one.');
          await g.say(L, '“I’m glad I met you tonight,” said Lisa.');
          g.art({ lisaEyes: 0 });
        }
        await g.n('Tonight, she said. And he said nothing.');
        g.sfx('heart'); g.music('after', 4);
        await g.wait(1800);
        await g.n('The bullet had gone through something she needed. She was dead before they could enjoy their moment.');
      }
    } },

    { id: 'after', title: 'What I Left Out', async run(g) {
      const S = g.s, F = S.flags, end = F.met ? 'truth' : F.dianna || F.fiancee ? 'half' : 'lie';
      if (end === 'truth') g.reveal();
      g.scene('street', { pair: false, relic: true, kiss: false }); g.rain(end === 'truth' ? 0 : null, false); g.music(end === 'truth' ? 'her' : 'after', 3);
      await g.wait(1500);
      await g.n('A few days later, Vicent’s body was found in a street not very far from the bar. An overdose of cough syrup, the paper said.');
      if (end === 'truth') {
        await g.n('It hadn’t rained since.');
        await g.n('Vicent was good looking, smarter than average, and he could have had almost any woman he wanted. He told one of them the truth, once, when it was too late to do her any good.');
        g.scene('eye', { lid: 1 });
        await g.wait(1500);
        await g.n(S.again ? 'You knew who I was this time. Thank you for coming back.' : 'You’ll have worked out who I am by now. He swore to take my left eye and make it his. So I was there for all of it.');
        await g.n('My father got me back. They opened the ground again and buried me that week, and this time I was whole.');
        await g.n('It doesn’t make up for anything. I want that written down.');
        await g.n('But she knew my name, and she said it kindly, and nobody had in a while.');
        await g.n('It’s a man’s loyalty that makes him a man.');
        await g.closeEye();
      } else {
        await g.n('It was still raining.');
        await g.n('Vicent was good looking, smarter than average, and he could have had almost any woman he wanted. None of that mattered, because he was a cheater. It cost him his fiancée, and Lisa, and his life.');
        await g.n('There’s something I left out.');
        await g.n('Lisa was the woman in the letter. You may have guessed. A Friday, a month before, the same bar, the table by the window. He’d tied his hair back, and he told her his name was Daniel.');
        await g.n(F.other ? 'He told her there had been somebody else. He didn’t tell her it was her.' : end === 'half' ? 'He told her I was dead. He didn’t tell her that she’d want to know why.' : 'She never knew there was anyone else. She died thinking they’d only just met.');
        await g.n('He knew her the moment she smiled at him. He could have told her at any point. You were there.');
        g.music(null, 2);
        await g.n(S.again ? 'You knew that already, and you let him do it again.' : 'You might be wondering how I’d know a thing like that.');
        g.scene('eye', { lid: 0 }); g.sfx('heart');
        await g.openEye();
        g.reveal(); g.music('her', 2);
        await g.n('He swore to take my left eye and make it his.');
        await g.n('I’ve been here all night.');
        await g.n('It’s a man’s loyalty that makes him a man.');
      }
      await g.end(end);
    } },
  ];

  const endings = {
    lie: { title: 'The rain never stops', line: 'Lisa died not knowing him.' },
    half: { title: 'Half of it', line: 'Lisa died one sentence short of it.' },
    truth: { title: 'The rain stops', line: 'Lisa died knowing.' },
  };

  const letter = ['Vicent darling,',
    'Tonight’s fight was because of me. I wanted to apologise sooner, but I couldn’t bear seeing you with that woman. I promise that it won’t happen again. I love you more than anything in this world, so don’t stay mad at me for too long.',
    'Another thing. Swear to me that if I die tonight, you will take my left eye and make it yours.',
    'I’m sorry for everything.', 'I love you.', 'Dianna'];

  const fresh = again => ({ flags: {}, lies: 0, truths: 0, withheld: [], notes: [], sky: null, again: !!again }); // sky: null means the rain follows the lies
  // What a choice does to the night. opt is null when the clock ran out.
  function record(S, list, opt) {
    if (!opt) return 'late';
    S.flags[opt.id] = true; if (opt.set) S.flags[opt.set] = true;
    if (opt.k === 'lie') S.lies++; if (opt.k === 'truth') S.truths++;
    const truth = list.find(o => o.un); if (truth && truth !== opt) S.withheld.push({ said: opt.t, truth: truth.un });
    if (opt.note) S.notes.push(opt.note);
    return opt.id;
  }
  const vicent = { name: 'Vicent', tag: 'the runaway', asks: 'What does Vicent do?', chapters, endings,
    recap: end => ({ from: 'withheld', head: end === 'truth' ? 'What he could have told her sooner' : 'What he never told her', empty: 'Nothing. He told her all of it.' }) };
  return { tales: { vicent }, letter, fresh, record }; // tales.js adds the other three
})();
if (typeof module !== 'undefined') module.exports = Story;
