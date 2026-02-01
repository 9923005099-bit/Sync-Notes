import PDFDocument from 'pdfkit';

const addSectionTitle = (doc, title) => {
  doc.moveDown(0.6);
  doc.font('Helvetica-Bold').fontSize(13).fillColor('#0f172a').text(title);
  doc.moveDown(0.3);
  doc.font('Helvetica').fontSize(10).fillColor('#334155');
};

const addBullets = (doc, items) => {
  (items || []).forEach((t) => {
    doc.text(`• ${t}`, { indent: 12 });
  });
};

export const renderNotesPdf = ({ meeting, notes, transcriptLines }) => {
  const doc = new PDFDocument({ size: 'A4', margin: 48 });

  const title = notes?.meetingTitle || meeting?.title || 'Meeting Notes';

  doc.font('Helvetica-Bold').fontSize(20).fillColor('#111827').text(title);
  doc.moveDown(0.3);

  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor('#475569')
    .text(`Date: ${new Date(meeting?.createdAt || Date.now()).toLocaleString()}`);

  if (notes?.host) {
    doc.text(`Host: ${notes.host}`);
  }

  doc.moveDown(0.6);
  doc
    .moveTo(doc.page.margins.left, doc.y)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y)
    .strokeColor('#e2e8f0')
    .stroke();

  addSectionTitle(doc, 'Summary');
  doc.text(notes?.summary || '—');

  addSectionTitle(doc, 'Meeting Overview');
  doc.text(notes?.overview || '—');

  addSectionTitle(doc, 'Key Discussion Points');
  if ((notes?.keyPoints || []).length === 0) doc.text('—');
  else addBullets(doc, notes.keyPoints);

  addSectionTitle(doc, 'Decisions Made');
  if ((notes?.decisions || []).length === 0) doc.text('—');
  else addBullets(doc, notes.decisions);

  addSectionTitle(doc, 'Action Items');
  if ((notes?.tasks || []).length === 0) {
    doc.text('—');
  } else {
    notes.tasks.forEach((t) => {
      const due = t.deadline ? ` (due ${t.deadline.slice(0, 10)})` : '';
      doc.text(`• ${t.title} — ${t.assignedTo || 'Unassigned'}${due}`, { indent: 12 });
    });
  }

  addSectionTitle(doc, 'Speaker-wise Notes');
  const speakerNotes = notes?.speakerNotes && typeof notes.speakerNotes === 'object' ? notes.speakerNotes : {};
  const speakers = Object.keys(speakerNotes);
  if (speakers.length === 0) {
    doc.text('—');
  } else {
    speakers.slice(0, 20).forEach((name) => {
      doc.moveDown(0.2);
      doc.font('Helvetica-Bold').fillColor('#0f172a').text(name);
      doc.font('Helvetica').fillColor('#334155');
      addBullets(doc, (speakerNotes[name] || []).slice(0, 12));
    });
  }

  addSectionTitle(doc, 'Transcript (Excerpt)');
  const excerpt = (transcriptLines || []).slice(0, 120);
  if (excerpt.length === 0) doc.text('—');
  else excerpt.forEach((line) => doc.text(line));

  return doc;
};
