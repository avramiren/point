(() => {
  const { state, gradeSubjects, gradeTerms, gradePeriods } = window.AvramiAdmin;
  if (!state) return;

  const studentSelect = document.querySelector("#report-card-student");
  const printButton = document.querySelector("#print-report-card");
  const studentName = document.querySelector("#report-card-student-name");
  const memberId = document.querySelector("#report-card-member-id");
  const tableHead = document.querySelector("#report-card-head");
  const tableBody = document.querySelector("#report-card-body");
  const reportStatus = document.querySelector("#report-card-status");
  const generateButton = document.querySelector("#generate-report-cards");
  const generateDialog = document.querySelector("#generate-report-dialog");
  const confirmGenerationButton = document.querySelector("#confirm-report-generation");
  let reportCardsGenerated = false;

  function getAverageGrade(member, term, subject) {
    const dailyGrades = member.dailyGrades?.[term] || {};
    const grades = Object.values(dailyGrades).flatMap((day) =>
      gradePeriods
        .map((period) => day?.[period]?.[subject])
        .filter(Number.isFinite)
    );

    if (grades.length) {
      return {
        grade: grades.reduce((total, grade) => total + grade, 0) / grades.length,
        dailyGradeCount: grades.length,
        isLegacy: false
      };
    }

    const legacyGrade = member.grades?.[term]?.[subject];
    return Number.isFinite(legacyGrade)
      ? { grade: legacyGrade, dailyGradeCount: 0, isLegacy: true }
      : { grade: null, dailyGradeCount: 0, isLegacy: false };
  }

  function renderReportCard() {
    const member = state.roster.find((person) => String(person.id) === studentSelect.value);
    tableHead.replaceChildren();
    tableBody.replaceChildren();

    const subjectHeading = document.createElement("th");
    subjectHeading.scope = "col";
    subjectHeading.textContent = "Subject";
    tableHead.append(subjectHeading);
    gradeTerms.forEach((term) => {
      const heading = document.createElement("th");
      heading.scope = "col";
      heading.textContent = term;
      tableHead.append(heading);
    });

    if (!member) {
      studentName.textContent = "No student selected";
      memberId.textContent = "";
      reportStatus.textContent = "There are no students in the roster.";
      return;
    }

    studentName.textContent = member.name;
    memberId.textContent = `Member ID: ${member.id}`;
    let gradesEntered = 0;
    let dailyGradesAveraged = 0;
    let legacyGradesShown = 0;

    gradeSubjects.forEach((subject) => {
      const row = document.createElement("tr");
      const subjectCell = document.createElement("th");
      subjectCell.scope = "row";
      subjectCell.textContent = subject;
      row.append(subjectCell);

      gradeTerms.forEach((term) => {
        const cell = document.createElement("td");
        const result = getAverageGrade(member, term, subject);
        if (reportCardsGenerated && Number.isFinite(result.grade)) {
          const roundedGrade = Number(result.grade.toFixed(1));
          cell.textContent = `${roundedGrade}%`;
          gradesEntered += 1;
          dailyGradesAveraged += result.dailyGradeCount;
          if (result.isLegacy) legacyGradesShown += 1;
        } else {
          cell.textContent = "—";
        }
        row.append(cell);
      });

      tableBody.append(row);
    });

    if (!reportCardsGenerated) {
      reportStatus.textContent = "Generate report cards to see average grades.";
    } else if (!gradesEntered) {
      reportStatus.textContent = "No grades are available for this student.";
    } else {
      reportStatus.textContent =
        `${dailyGradesAveraged} daily grades averaged across ${gradesEntered} subject terms.` +
        (legacyGradesShown
          ? ` ${legacyGradesShown} existing term ${legacyGradesShown === 1 ? "grade was" : "grades were"} shown where no daily grades exist.`
          : "");
    }
  }

  state.roster.forEach((person) => {
    const option = document.createElement("option");
    option.value = String(person.id);
    option.textContent = `${person.name} (${person.id})`;
    studentSelect.append(option);
  });

  studentSelect.addEventListener("change", renderReportCard);
  printButton.addEventListener("click", () => window.print());
  generateButton.addEventListener("click", () => generateDialog.showModal());
  confirmGenerationButton.addEventListener("click", () => {
    reportCardsGenerated = true;
    renderReportCard();
  });
  studentSelect.value = state.roster.length ? String(state.roster[0].id) : "";
  renderReportCard();
  printButton.disabled = true;
  confirmGenerationButton.addEventListener("click", () => {
    printButton.disabled = false;
  });
  generateDialog.showModal();
})();
