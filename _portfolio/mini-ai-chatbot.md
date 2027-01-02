---
title: 'Mini AI Chatbot'
excerpt: "A tiny AI model, trained from scratch, that answers questions about my work.<br/><img src='/images/mini-ai-chatbot.png' alt='The chatbot answering whether I can lead a team'>"
collection: portfolio
permalink: /portfolio/mini-ai-chatbot/
---

A very small AI model that answers questions about my work and holds simple conversations. You can try it on this site: press **Ask about my work** in the bottom corner.

It is trained from scratch, and only on my professional information. It runs in the visitor's browser, without an outside AI service, so questions stay on the visitor's device.

**Please note:** this is a lightweight language model (a very small LLM), so it can make mistakes. It should generally point you to my relevant projects and details, but please check the linked pages or email me for anything important.

## My part

**Personal project.** I came up with the idea and set the goals, and built the code with AI coding tools.

## How it answers a question

{% include chatbot-answering.html %}

- **Checked sentences:** the model chooses among 433 possible replies, built from 97 sentence patterns. This keeps it from making up facts, but it can still choose the wrong reply.
- **Inferred skills:** my CV lists some skills, and others are inferred from my projects. For a question like "Can Thad lead a team?", it lists the projects that show it.
- **Unlisted topics:** if a tool or topic isn't in its fact sheet, it says so and points to the closest thing that is.

## How it was trained

{% include chatbot-training.html %}

## Technical details

- **Model:** a decoder-only transformer with 3 layers, 4 attention heads and 128 values per word, about 744,000 parameters in total.
- **Vocabulary:** 2,223 entries: question words, reply words, and markers for the topic and the last kind of question.
- **Training:** PyTorch on a laptop processor, without a graphics card. The main run took about 15 minutes, followed by short top-ups for weak spots.
- **In the browser:** the model runs in plain JavaScript, with no AI library. The files load only when the chat window is opened.
- **Testing:** it got 31 of 36 new questions right on the first try, and I then fixed the misses. I also test it with topics that aren't on this site, to catch a wrong "Yes".

## Limits

It can misread a question, especially a long or unusual one. It only knows my professional work, and it only understands English.

## Images

![The chatbot answering whether I can lead a team](/images/mini-ai-chatbot.png)
