-- A new prompt purpose: the assistant that answers questions about how TechMock AI works.
ALTER TABLE "prompt_template" DROP CONSTRAINT "ck_prompt_template_purpose";
ALTER TABLE "prompt_template"
  ADD CONSTRAINT "ck_prompt_template_purpose"
    CHECK ("muc_dich" IN (
      'INTERVIEW', 'HINT', 'FEEDBACK', 'EVALUATION',
      'REFACTOR', 'CONTENT', 'CV', 'QUESTIONNAIRE_ANALYSIS', 'ASSISTANT'
    ));
