function fitFont(element: HTMLElement, sizes: readonly number[], fits: () => boolean): void {
  for (const size of sizes) {
    element.style.fontSize = `${size}px`;
    if (fits()) return;
  }
}

export function fitSplitQuestionText(question: HTMLElement, height: number): void {
  const prompt = question.querySelector<HTMLElement>(':scope > .nq-q-prompt');
  const text = prompt?.querySelector<HTMLElement>('p');
  if (prompt && text) {
    // Keep room for the diagram even when the prompt wraps onto several lines.
    prompt.style.removeProperty('grid-template-rows');
    const hasImage = !!prompt.querySelector('img');
    const illustratedChoice = hasImage && question.classList.contains('nq-q-choice');
    const heightLimit = hasImage
      ? parseFloat(getComputedStyle(prompt).gridTemplateRows)
      : Math.floor(height * 0.94);
    const sizes = illustratedChoice
      ? [38, 34, 30, 26, 22, 18, 16, 14, 12]
      : [50, 46, 42, 38, 34, 30, 26, 22, 18, 16, 14, 12];
    fitFont(text, sizes, () => text.offsetHeight <= heightLimit && text.scrollWidth <= text.clientWidth + 1);
    if (hasImage && text.offsetHeight > heightLimit) {
      prompt.style.gridTemplateRows = `${text.offsetHeight}px minmax(0, 1fr)`;
    }
  }

  for (const choice of question.querySelectorAll<HTMLElement>('.nq-q-choices .nq-choice')) {
    const content = choice.querySelector<HTMLElement>('.nq-choice-content');
    if (!content) continue;
    const style = getComputedStyle(choice);
    const heightLimit =
      choice.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - 4;
    const widthLimit = choice.clientWidth - 60;
    const image = content.querySelector('img');
    if (image) {
      const hasText = !!content.textContent?.trim();
      image.style.maxHeight = `${Math.max(20, Math.floor(heightLimit * (hasText ? 0.5 : 1)))}px`;
    }
    content.style.removeProperty('transform');
    fitFont(
      content,
      [44, 40, 36, 32, 28, 24, 20, 18, 16, 14, 12],
      () => content.scrollHeight <= heightLimit && content.scrollWidth <= widthLimit,
    );
    const scale = Math.min(1, heightLimit / Math.max(1, content.scrollHeight));
    if (scale < 1) content.style.transform = `scale(${scale})`;
  }
}
