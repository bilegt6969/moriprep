import { readFile, stat } from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import path from "path";

// Cache the questions data in memory to avoid repeated file reads
let cachedRWQuestionsData: any = null;
let cachedMathQuestionsData: any = null;
let cachedMathQuestionsModifiedAt: number | null = null;
let cachedOctoberSATData: any = null;
let cachedOctoberSATMathData: any = null;
let cachedAugustSATData: any = null;

// Responses depend only on the URL, and the data only changes with a deploy
// (which also clears Vercel's CDN cache), so the CDN can serve repeats.
const CACHE_HEADERS = {
  "Cache-Control":
    "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800",
};
// raw_text repeats `question` and no client reads it.
const ALWAYS_OMITTED = ["raw_text"];
// view=list is for browsing (the question bank): no answers or explanations.
const LIST_OMITTED = [
  "raw_text",
  "rationale",
  "choices",
  "correct_answer",
  "correct_answer_text",
];

function omitFields(data: unknown, omit: readonly string[]): unknown {
  if (!Array.isArray(data)) return data;
  return data.map((question) => {
    if (!question || typeof question !== "object") return question;
    const copy: Record<string, unknown> = { ...question };
    for (const key of omit) delete copy[key];
    return copy;
  });
}

async function loadQuestionsData(
  testType: string = "Reading and Writing",
  source: string = "default",
  request?: NextRequest,
) {
  if (source === "august_2026") {
    if (cachedAugustSATData === null) {
      try {
        const filePath = path.join(
          process.cwd(),
          "public",
          "data",
          "august_2026_questions.json",
        );
        const fileContent = await readFile(filePath, "utf-8");
        const rawData = JSON.parse(fileContent);
        if (!Array.isArray(rawData)) {
          throw new Error("August 2026 question data must be an array");
        }

        cachedAugustSATData = rawData.map((question: any, index: number) => {
          if (
            typeof question?.id !== "string" ||
            !Array.isArray(question.options) ||
            question.options.length !== 4 ||
            !Number.isInteger(question.c_answer) ||
            question.c_answer < 0 ||
            question.c_answer >= question.options.length ||
            !question.options.every(
              (option: any) => typeof option?.text === "string",
            )
          ) {
            throw new Error(
              `Invalid August 2026 question at position ${question?.position ?? index + 1}`,
            );
          }

          const choices = Object.fromEntries(
            question.options.map((option: any, optionIndex: number) => [
              String.fromCharCode(65 + optionIndex),
              option.text,
            ]),
          );
          const correctAnswer = String.fromCharCode(65 + question.c_answer);

          return {
            question_id: `aug26-q${String(question.position ?? index + 1).padStart(3, "0")}`,
            assessment: "August 2026 SAT",
            test: "August 2026 SAT",
            domain: "Reading and Writing",
            skill: "Reading and Writing",
            difficulty: "Medium",
            passage: question.passage ?? "",
            prompt: question.prompt ?? "",
            question: question.prompt ?? "",
            choices,
            correct_answer: correctAnswer,
            correct_answer_text: choices[correctAnswer],
            rationale: question.explanation ?? "",
            parse_status: "strict",
            source_file: "combined.json",
            has_graphic: false,
            graphics: [],
            has_underline: false,
            raw_text: [question.passage, question.prompt]
              .filter(Boolean)
              .join("\n"),
            section: "Reading and Writing",
            question_number: question.position,
            question_type: "mcq",
          };
        });
      } catch (error) {
        console.error("Error loading August 2026 questions:", error);
        throw error;
      }
    }
    return cachedAugustSATData;
  }

  if (source === "october_sat") {
    // Determine which JSON file to load based on test type
    const isMath = testType === "Math";
    const dataFile = isMath
      ? "october_sat_math_questions.json"
      : "october_sat_rw_questions.json";
    const cacheVar = isMath ? cachedOctoberSATMathData : cachedOctoberSATData;

    if (cacheVar === null) {
      console.log(
        `Loading October SAT ${testType} questions from /data/${dataFile}...`,
      );

      try {
        const filePath = path.join(process.cwd(), "public", "data", dataFile);
        const fileContent = await readFile(filePath, "utf-8");
        console.log("File read successfully, size:", fileContent.length);
        const rawData = JSON.parse(fileContent);

        // Flatten the nested module structure into a single array of questions
        if (rawData.modules && Array.isArray(rawData.modules)) {
          const allQuestions: any[] = [];
          rawData.modules.forEach((mod: any) => {
            if (mod.questions && Array.isArray(mod.questions)) {
              // Add module metadata to each question
              const questionsWithMetadata = mod.questions.map((q: any) => ({
                ...q,
                module_level: mod.module_level,
                module: mod.module,
              }));
              allQuestions.push(...questionsWithMetadata);
            }
          });

          // Filter out bad questions (duplicate_of exists)
          // Allow both multiple choice (has choices) and student-produced response (has correct_answer)
          const usableQuestions = allQuestions.filter(
            (q: any) =>
              !q.duplicate_of &&
              ((q.choices && Object.keys(q.choices).length > 0) ||
                q.question_type === "student_produced_response"),
          );

          // Limit to 22 questions per module for October SAT Math AFTER filtering
          // Group by module and limit each to 22
          let finalQuestions = usableQuestions;
          if (isMath) {
            const questionsByModule: Record<string, any[]> = {};
            usableQuestions.forEach((q) => {
              const moduleKey = q.module || q.module_level;
              if (!questionsByModule[moduleKey]) {
                questionsByModule[moduleKey] = [];
              }
              questionsByModule[moduleKey].push(q);
            });

            // Take first 22 from each module
            const limitedQuestions: any[] = [];
            Object.values(questionsByModule).forEach((moduleQuestions) => {
              limitedQuestions.push(...moduleQuestions.slice(0, 22));
            });

            finalQuestions = limitedQuestions;
          }

          if (isMath) {
            cachedOctoberSATMathData = finalQuestions;
          } else {
            cachedOctoberSATData = finalQuestions;
          }

          console.log(
            `October SAT ${testType} questions loaded and cached. Total questions:`,
            finalQuestions.length,
            `(filtered from ${allQuestions.length})`,
          );
        } else {
          // Fallback: if no modules structure, use the data as-is
          if (isMath) {
            cachedOctoberSATMathData = rawData;
          } else {
            cachedOctoberSATData = rawData;
          }
          console.log(
            `October SAT ${testType} data loaded (non-modular format). Total questions:`,
            Array.isArray(rawData) ? rawData.length : 0,
          );
        }
      } catch (error) {
        console.error("Error loading October SAT data:", error);
        throw error;
      }
    }
    return isMath ? cachedOctoberSATMathData : cachedOctoberSATData;
  }

  if (testType === "Math") {
    try {
      const filePath = path.join(
        process.cwd(),
        "public",
        "data",
        "math_questions.json",
      );
      const { mtimeMs } = await stat(filePath);
      if (
        cachedMathQuestionsData !== null &&
        cachedMathQuestionsModifiedAt === mtimeMs
      ) {
        return cachedMathQuestionsData;
      }

      console.log("Loading math questions from /data/math_questions.json...");
      const fileContent = await readFile(filePath, "utf-8");
      cachedMathQuestionsData = JSON.parse(fileContent);
      cachedMathQuestionsModifiedAt = mtimeMs;
      console.log(
        "Math questions loaded and cached. Total questions:",
        cachedMathQuestionsData.length,
      );
    } catch (error) {
      console.error("Error loading math_questions.json:", error);
      throw new Error("Failed to load math_questions.json from filesystem");
    }
    return cachedMathQuestionsData;
  } else {
    if (cachedRWQuestionsData === null) {
      console.log("Loading questions from /data/questions.json...");

      try {
        const filePath = path.join(
          process.cwd(),
          "public",
          "data",
          "questions.json",
        );
        const fileContent = await readFile(filePath, "utf-8");
        cachedRWQuestionsData = JSON.parse(fileContent);
        console.log(
          "Questions loaded and cached. Total questions:",
          cachedRWQuestionsData.length,
        );
      } catch (error) {
        console.error("Error loading questions.json:", error);
        throw new Error("Failed to load questions.json from filesystem");
      }
    }
    return cachedRWQuestionsData;
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const test = searchParams.get("test") || "Reading and Writing";
    const source = searchParams.get("source") || "default";
    const questionsData = await loadQuestionsData(test, source, request);

    const domain = searchParams.get("domain");
    const difficulty = searchParams.get("difficulty");
    const skill = searchParams.get("skill");
    const exactSkills = searchParams
      .getAll("skill[]")
      .map((value) => value.trim())
      .filter(Boolean);
    const limit = searchParams.get("limit");
    const offset = searchParams.get("offset");
    const question_id = searchParams.get("question_id");
    const question_ids = searchParams.get("question_ids");
    const count_only = searchParams.get("count_only");
    const domains_only = searchParams.get("domains_only");
    const skills_only = searchParams.get("skills_only");
    const attempt_filter = searchParams.get("attempt_filter");
    const status_filter = searchParams.get("status_filter");
    const module_level = searchParams.get("module_level"); // For October SAT adaptive routing
    const omit =
      searchParams.get("view") === "list" ? LIST_OMITTED : ALWAYS_OMITTED;
    const reply = (data: unknown) =>
      NextResponse.json(omitFields(data, omit), { headers: CACHE_HEADERS });

    console.log("Query params:", {
      test,
      source,
      domain,
      difficulty,
      skill,
      limit,
      offset,
      question_id,
      question_ids,
      count_only,
      domains_only,
      skills_only,
      attempt_filter,
      status_filter,
      module_level,
    });

    // If question_id is provided, return only that question
    if (question_id) {
      let filtered = questionsData;

      // Log initial counts for debugging
      console.log("Total questions in database:", questionsData.length);
      console.log(
        "Questions with domain:",
        questionsData.filter((q: any) => q.domain).length,
      );
      console.log(
        "Questions with difficulty:",
        questionsData.filter((q: any) => q.difficulty).length,
      );

      // Log unique domain names in database
      const uniqueDomains = Array.from(
        new Set(questionsData.map((q: any) => q.domain).filter(Boolean)),
      );
      console.log("Unique domains in database:", uniqueDomains);
      console.log("Unique domains in database:", uniqueDomains);
      console.log(
        "Domain counts:",
        uniqueDomains.map((d) => ({
          domain: d,
          count: questionsData.filter((q: any) => q.domain === d).length,
        })),
      );

      // Log unique skill names in database
      const uniqueSkills = Array.from(
        new Set(questionsData.map((q: any) => q.skill).filter(Boolean)),
      );
      console.log("Unique skills in database:", uniqueSkills);
      console.log(
        "Skill counts:",
        uniqueSkills.map((s) => ({
          skill: s,
          count: questionsData.filter((q: any) => q.skill === s).length,
        })),
      );

      const question = filtered.find((q: any) => q.question_id === question_id);
      if (question) {
        console.log("Found question by ID:", question_id);
        return reply([question]);
      } else {
        console.log("Question not found:", question_id);
        return reply([]);
      }
    }

    // If question_ids is provided, return only those questions
    if (question_ids) {
      const ids = question_ids.split(",").map((id) => id.trim());
      const filteredQuestions = questionsData.filter((q: any) =>
        ids.includes(q.question_id),
      );
      console.log("Found", filteredQuestions.length, "questions by IDs");
      return reply(filteredQuestions);
    }

    // If domains_only is true, return just unique domains
    if (domains_only === "true") {
      const domains = Array.from(
        new Set(questionsData.map((q: any) => q.domain)),
      );
      console.log("Returning domains only:", domains.length);
      return reply(domains);
    }

    // If skills_only is true, return just unique skills
    if (skills_only === "true") {
      const skills = Array.from(
        new Set(questionsData.map((q: any) => q.skill)),
      );
      console.log("Returning skills only:", skills.length);
      return reply(skills);
    }

    // breakdown=true returns question counts per domain, skill and difficulty
    // in one response, for the Question Rush skill tree.
    if (searchParams.get("breakdown") === "true") {
      const domains: Record<
        string,
        { total: number; skills: Record<string, number> }
      > = {};
      const difficulties: Record<string, number> = {};
      for (const q of questionsData as any[]) {
        const d = q.domain || "Other";
        const s = q.skill || "Other";
        domains[d] ??= { total: 0, skills: {} };
        domains[d].total += 1;
        domains[d].skills[s] = (domains[d].skills[s] ?? 0) + 1;
        if (q.difficulty) {
          difficulties[q.difficulty] = (difficulties[q.difficulty] ?? 0) + 1;
        }
      }
      return NextResponse.json(
        { total: questionsData.length, domains, difficulties },
        { headers: { "Cache-Control": "public, max-age=300" } },
      );
    }

    let filtered = questionsData;

    // Log initial counts for debugging
    console.log("Total questions in database:", questionsData.length);
    console.log(
      "Questions with domain:",
      questionsData.filter((q: any) => q.domain).length,
    );
    console.log(
      "Questions with difficulty:",
      questionsData.filter((q: any) => q.difficulty).length,
    );

    // Log unique domain names in database
    const uniqueDomains = Array.from(
      new Set(questionsData.map((q: any) => q.domain).filter(Boolean)),
    );
    console.log("Unique domains in database:", uniqueDomains);
    console.log(
      "Domain counts:",
      uniqueDomains.map((d) => ({
        domain: d,
        count: questionsData.filter((q: any) => q.domain === d).length,
      })),
    );

    // Log unique skill names in database
    const uniqueSkills = Array.from(
      new Set(questionsData.map((q: any) => q.skill).filter(Boolean)),
    );
    console.log("Unique skills in database:", uniqueSkills);
    console.log(
      "Skill counts:",
      uniqueSkills.map((s) => ({
        skill: s,
        count: questionsData.filter((q: any) => q.skill === s).length,
      })),
    );

    if (domain) {
      const domains = domain.split(",").map((d) => d.trim());
      const beforeFilter = filtered.length;
      filtered = filtered.filter((q: any) => domains.includes(q.domain));
      console.log(
        `Domain filter: ${domains.join(", ")} - Before: ${beforeFilter}, After: ${filtered.length}`,
      );
    }
    if (difficulty) {
      const difficulties = difficulty.split(",").map((d) => d.trim());
      const beforeFilter = filtered.length;
      filtered = filtered.filter((q: any) =>
        difficulties.includes(q.difficulty),
      );
      console.log(
        `Difficulty filter: ${difficulties.join(", ")} - Before: ${beforeFilter}, After: ${filtered.length}`,
      );
    }
    const skills = [
      ...new Set([
        ...(skill ? skill.split(",").map((s) => s.trim()) : []),
        ...exactSkills,
      ]),
    ];
    if (skills.length > 0) {
      const beforeFilter = filtered.length;
      filtered = filtered.filter((q: any) => skills.includes(q.skill));
      console.log(
        `Skill filter: ${skills.join(", ")} - Before: ${beforeFilter}, After: ${filtered.length}`,
      );
    }

    // Filter by module_level for October SAT adaptive routing
    // Note: The JSON data uses "module" field (e.g., "Module 1"), not "module_level"
    // We map the API parameter to the correct field name
    if (module_level) {
      const beforeFilter = filtered.length;
      console.log("module_level values in data:", [
        ...new Set(filtered.map((q: any) => q.module_level)),
      ]);
      console.log("module values in data:", [
        ...new Set(filtered.map((q: any) => q.module)),
      ]);
      // Try module_level first, fall back to module field
      filtered = filtered.filter(
        (q: any) =>
          q.module_level === module_level || q.module === module_level,
      );
      console.log(
        `Module level filter: ${module_level} - Before: ${beforeFilter}, After: ${filtered.length}`,
      );
    }

    // Note: attempt_filter and status_filter are handled client-side
    // since we don't have Firebase Admin SDK credentials configured

    // sample=N returns N random questions from the filtered set, so clients
    // like the Daily Mix don't download the whole bank to pick a handful.
    const sample = Number(searchParams.get("sample"));
    if (Number.isInteger(sample) && sample > 0) {
      const pool = [...filtered];
      const take = Math.min(sample, 100, pool.length);
      for (let i = 0; i < take; i += 1) {
        const j = i + Math.floor(Math.random() * (pool.length - i));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return NextResponse.json(omitFields(pool.slice(0, take), omit), {
        headers: { "Cache-Control": "no-store" },
      });
    }

    // If count_only is true, return just the count
    if (count_only === "true") {
      console.log("Returning count only:", filtered.length);
      return reply({ count: filtered.length });
    }

    if (limit) {
      const limitNum = parseInt(limit);
      const offsetNum = offset ? parseInt(offset) : 0;
      filtered = filtered.slice(offsetNum, offsetNum + limitNum);
    }

    console.log("Returning", filtered.length, "questions");
    return reply(filtered);
  } catch (error) {
    console.error("Error fetching questions:", error);
    return NextResponse.json(
      { error: "Failed to fetch questions" },
      { status: 500 },
    );
  }
}
