"use client";

import { ArrowLeft, Copy, Mail, Share2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ReactNode, useState } from "react";
import Script from "next/script";

const blogPosts: Record<
  string,
  {
    title: string;
    date: string;
    author: string;
    categories: string[];
    content: ReactNode;
  }
> = {
  "beyond-the-sat-accessible-university-preparation": {
    title:
      "Beyond the SAT: Making IELTS and Mongolia's Entrance Exam Preparation Accessible to Everyone",
    date: "27 November, 2026",
    author: "Bytecode Team",
    categories: ["News", "Education"],
    content: (
      <>
        <p className="pb-8">
          University preparation in Mongolia is not a single-examination
          journey. A student may need the Digital SAT for study abroad, IELTS
          for an international application, or Mongolia's national university
          entrance examination (ЭЕШ) for a university at home.
        </p>
        <p className="pb-8">
          Mori Prep is expanding to support all three pathways. The goal is
          simple: let students find the preparation tools they need in one
          accessible place.
        </p>

        <section id="why-expand" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            University preparation should not be fragmented
          </h2>
          <p className="pb-8">
            Students can currently encounter preparation materials across
            YouTube, Facebook, Telegram, textbooks, private courses, and
            separate websites. Finding a resource is only part of the task;
            knowing whether it is useful and how it connects to the next step
            can be just as difficult.
          </p>
          <p className="pb-8">
            This expansion is about bringing complementary preparation
            experiences together while reducing the amount of searching a
            student must do.
          </p>
        </section>

        <section id="three-pathways" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Three pathways, one platform
          </h2>
          <p className="pb-8">
            <strong>Digital SAT.</strong> Mori Prep will continue developing
            structured practice, explanations, performance tracking, and
            preparation resources around the Digital SAT.
          </p>
          <p className="pb-8">
            <strong>IELTS.</strong> We are beginning work on resources for
            Listening, Reading, Writing, and Speaking. The aim is to help
            students understand the format, practice question types, and
            develop the skills required for their target score.
          </p>
          <p className="pb-8">
            <strong>Mongolia's national entrance examination (ЭЕШ).</strong>{" "}
            We will add subject-based practice and learning materials for
            students preparing for Mongolian universities. Preparation quality
            should not depend solely on a student's school or access to private
            tutoring.
          </p>
        </section>

        <section id="shared-philosophy" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            The same opportunity, regardless of the goal
          </h2>
          <p className="pb-8">
            Mori Prep is not only for students who plan to study abroad. It is
            for every student who wants to learn and is willing to work toward
            the next step.
          </p>
          <p className="pb-8">
            A student aiming for a university in the United States and a student
            aiming for the National University of Mongolia may need different
            examinations. Their ambitions differ, but their access to useful
            preparation should not.
          </p>
        </section>

        <section id="building-the-platform" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            What we are building next
          </h2>
          <p className="pb-8">
            IELTS and ЭЕШ preparation will be released as learning materials,
            practice banks, and platform experiences are ready. We expect each
            section to grow over time rather than launch as a collection of
            unconnected content.
          </p>
          <ul className="list-disc pl-6 pb-8 space-y-2">
            <li>Clear organization by examination, section, subject, and skill</li>
            <li>Practice resources that show where a student needs to improve</li>
            <li>Explanations and review materials designed for independent learning</li>
            <li>A consistent and accessible experience across every pathway</li>
          </ul>
        </section>

        <section id="free-and-accessible" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Expanding access, without an access fee
          </h2>
          <p className="pb-8">
            Mori Prep remains a non-profit educational initiative. Our expansion
            does not change our intention to keep fundamental preparation
            resources free and focused on learning rather than payment.
          </p>
          <p className="pb-8">
            We know a website cannot solve every problem in Mongolian education.
            But building useful, accessible preparation infrastructure is a
            meaningful place to start.
          </p>
        </section>

        <section id="your-path" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Your goals. Your path. Your opportunity.
          </h2>
          <p className="pb-8">
            The Digital SAT, IELTS, and ЭЕШ lead to different futures, but they
            share a common starting point: a student deserves the opportunity to
            prepare with quality resources.
          </p>
          <p className="pb-8">
            Mori Prep is growing to support more of those journeys—from
            international applications to universities across Mongolia.
            Education should open doors, not create new barriers.
          </p>
        </section>

        <p className="pb-8">
          <strong>
            Hope for the best. Work as hard as you can. And give yourself a chance.
          </strong>
        </p>
        <p className="pb-8">— The Bytecode Team</p>

        <section id="about-mori-prep" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            About Mori Prep
          </h2>
          <p className="pb-8">
            Mori Prep is a non-profit open education initiative by Bytecode
            dedicated to making high-quality examination preparation and
            university resources accessible to students in Mongolia. It brings
            together Digital SAT, IELTS, and national entrance examination
            preparation.
          </p>
          <p className="pb-8">
            <strong>Explore Mori Prep:</strong> One platform. More
            opportunities. Start learning for free.
          </p>
        </section>
      </>
    ),
  },
  "building-an-ai-tutor-for-digital-sat": {
    title:
      "Building an AI Tutor for the Digital SAT: What We’re Learning at Mori Prep",
    date: "21 November, 2026",
    author: "Bytecode Team",
    categories: ["News", "Education", "AI"],
    content: (
      <>
        <p className="pb-8">
          Anyone can ask an AI to solve a math problem. Making an AI that helps
          a student learn to solve it is harder, and it is the problem we have
          been working on at Mori Prep.
        </p>
        <p className="pb-8">
          This post explains what we are building, how it works, and what is not
          ready yet.
        </p>

        <section id="why-ai-tutor" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Why an AI tutor?
          </h2>
          <p className="pb-8">
            Mori Prep exists so that financial status never stands between a
            Mongolian student and world-class higher education. Free practice
            questions are a start, but a student who gets a question wrong still
            needs to know <em>why</em>. Private tutoring answers that need, and
            it is expensive and unevenly available.
          </p>
          <p className="pb-8">
            An AI tutor could offer part of that help to every student: a
            patient explanation at any hour, a follow-up question when something
            is unclear, and a second attempt from a different angle.
          </p>
        </section>

        <section id="confident-wrong-answers" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            The risk: confident wrong answers
          </h2>
          <p className="pb-8">
            AI models can sound completely sure while being completely wrong.
            For a student studying alone, an incorrect explanation is worse than
            none, because they may memorize the mistake.
          </p>
          <p className="pb-8">
            So we did not build the tutor around a single model. We separated
            the work into stages:
          </p>
          <ul className="list-disc pl-6 pb-8 space-y-2">
            <li>
              <strong>Solver:</strong> works through the question and proposes
              an answer.
            </li>
            <li>
              <strong>Independent verifier:</strong> re-checks the work
              separately. For math, it recomputes the arithmetic and tests the
              answer against the original equation using deterministic tools,
              instead of trusting the solver.
            </li>
            <li>
              <strong>Tutor voice:</strong> turns the checked result into a
              conversational explanation.
            </li>
          </ul>
          <p className="pb-8">
            Students see the result of the check. A reply is labeled{" "}
            <strong>checked</strong> when an independent check agrees,{" "}
            <strong>unverified</strong> when we could not confirm it, and it
            warns the student when our own check <strong>disagrees</strong> with
            the answer. We would rather admit uncertainty than hide it.
          </p>
        </section>

        <section id="measuring-progress" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            How we measure progress
          </h2>
          <p className="pb-8">
            An AI that “feels” better is not necessarily better. We therefore
            test candidate versions on a benchmark of original SAT-style
            questions, with answer keys kept apart from the solver. Math keys
            are checked computationally. We compare versions on the same
            questions and only adopt a change when the evidence supports it.
          </p>
          <p className="pb-8">
            We reject changes that improve one number while damaging another. A
            tutor that is faster but less accurate has not improved. Along the
            way we also learned that small test sets can mislead, which is why
            we keep expanding them.
          </p>
        </section>

        <section id="what-is-not-ready" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            What isn’t ready
          </h2>
          <p className="pb-8">
            Being honest about limits matters more to us than a polished
            announcement.
          </p>
          <ul className="list-disc pl-6 pb-8 space-y-2">
            <li>
              <strong>English first.</strong> Our tutor currently works in
              English. Natural, accurate Mongolian is the next major challenge.
              Our early experiments showed that small models cannot yet explain
              SAT concepts well in Mongolian, so we will not ship it until it
              has been built from reviewed Mongolian examples and checked by
              native speakers.
            </li>
            <li>
              <strong>Reading and Writing is harder to verify.</strong> Math has
              deterministic checks. Grammar and rhetoric questions do not, so
              those answers are more often marked unverified.
            </li>
            <li>
              <strong>Humans stay in the loop.</strong> Our answer keys for
              original questions are machine-checked, not human-validated, and
              student-facing Mongolian will require native-speaker review.
            </li>
            <li>
              <strong>It will make mistakes.</strong> The tutor is a study aid
              and does not replace the official explanations or your teachers.
            </li>
          </ul>
        </section>

        <section id="where-we-are-going" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Where we’re going
          </h2>
          <ul className="list-disc pl-6 pb-8 space-y-2">
            <li>
              Natural conversation, with no forms or menus. Students just type
              their question.
            </li>
            <li>
              Mongolian explanations that read as if a Mongolian teacher wrote
              them.
            </li>
            <li>
              Larger and harder benchmarks, so we can tell real improvement from
              noise.
            </li>
            <li>
              Learning analytics, connecting to our earlier work on whether
              students actually retain what they practice.
            </li>
          </ul>
          <p className="pb-8">
            The goal is the same one we wrote about before: education technology
            should be measured by how well students learn, not by how many tools
            we ship.
          </p>
          <p className="pb-8 font-semibold">
            If you are a Mongolian teacher or fluent speaker who would like to
            help review our explanations, we would love to hear from you.
          </p>
        </section>
      </>
    ),
  },
  "rethinking-educational-technology-mongolia": {
    title:
      "From Digital Classrooms to Better Learning: Rethinking Educational Technology in Mongolia",
    date: "7 November, 2026",
    author: "Bytecode Team",
    categories: ["News", "Education", "EdTech", "Data Science"],
    content: (
      <>
        <p className="pb-8">
          Technology is becoming an increasingly visible part of Mongolia's
          education system. From national learning platforms such as Medle to
          AI-powered educational tools, digital transformation is creating new
          opportunities for students and teachers. Yet an important question
          remains: Are these technologies actually helping students learn
          better?
        </p>
        <p className="pb-8">
          For Mongolia, this question goes beyond introducing computers into
          classrooms or making educational materials available online. It
          concerns how technology can address differences in learning
          opportunities, improve teaching practices, and help students retain
          what they learn.
        </p>

        <section id="challenge-beyond-access" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            The Challenge Goes Beyond Access
          </h2>
          <p className="pb-8">
            Mongolia faces a distinctive set of educational challenges. Its
            widely dispersed population, differences between urban and rural
            schools, and uneven access to educational resources make delivering
            consistent learning opportunities particularly difficult.
          </p>
          <p className="pb-8">
            The Ministry of Education's 2026–2028 action plan highlights
            significant differences in educational outcomes between urban and
            rural students. It also identifies digital transformation, including
            AI-assisted teaching and data-driven educational management, as
            priorities for addressing these challenges.
          </p>
          <p className="pb-8">
            Simply providing students with access to digital platforms, however,
            does not guarantee improved academic performance. A student who
            completes an online lesson may still struggle to apply the concept
            independently. Similarly, access to educational resources does not
            necessarily translate into consistent preparation or long-term
            knowledge retention.
          </p>
          <p className="pb-8">
            The challenge is therefore not only to make education digital, but
            to make digital education effective.
          </p>
        </section>

        <section id="evidence-based-education" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Moving Towards Evidence-Based Education
          </h2>
          <p className="pb-8">
            One promising opportunity lies in combining educational technology
            with data science.
          </p>
          <p className="pb-8">
            Digital learning environments can help educators understand how
            students interact with educational materials. By examining patterns
            in student performance, preparation habits, assessment results, and
            learning progress, educational platforms can provide insights that
            are difficult to obtain through traditional classroom assessments
            alone.
          </p>
          <p className="pb-8">
            For example, learning analytics can help identify which concepts
            students repeatedly struggle with, how performance changes after
            additional practice, and whether students retain previously learned
            material over time.
          </p>
          <p className="pb-8">
            These measurements can help educators move beyond simply asking
            whether students completed their assignments. Instead, they can
            examine whether students understood the material, improved their
            performance, and retained the knowledge.
          </p>
          <p className="pb-8">
            This approach also creates opportunities for more personalized
            learning. Rather than providing every student with identical
            exercises, educational systems can use assessment results to
            identify individual learning needs and recommend appropriate
            practice materials.
          </p>
        </section>

        <section id="mongolia-already-exploring" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            What Mongolia Is Already Exploring
          </h2>
          <p className="pb-8">
            Mongolia has begun taking steps towards integrating technology into
            its broader educational infrastructure.
          </p>
          <p className="pb-8">
            In July 2026, the World Bank published an overview of Mongolia's
            approach to scaling artificial intelligence in education. Among the
            initiatives discussed was the Teacher Virtual Assistant, introduced
            through the national Medle platform. The tool is designed to assist
            teachers with lesson planning and differentiated mathematics
            exercises for Grades 1–5.
          </p>
          <p className="pb-8">
            The initiative is particularly interesting because it connects AI
            applications with curriculum-aligned educational content and
            stronger education data systems.
          </p>
          <p className="pb-8">
            However, the effectiveness of these technologies will ultimately
            depend on their educational outcomes. Their success should be
            evaluated not only through adoption rates or the number of available
            resources, but also through measurable improvements in teaching
            practices and student learning.
          </p>
        </section>

        <section id="educational-research" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            The Role of Educational Research
          </h2>
          <p className="pb-8">
            For EdTech to create meaningful change in Mongolia, technological
            development must be accompanied by continuous educational research.
          </p>
          <p className="pb-8">
            This means studying how students learn, identifying barriers to
            academic progress, and evaluating whether digital interventions
            produce measurable improvements.
          </p>
          <p className="pb-8">
            Several approaches can contribute to this process:
          </p>
          <ul className="list-disc pl-6 pb-8 space-y-2">
            <li>
              Learning analytics: Examining student engagement, preparation
              patterns, assessment performance, and progress over time.
            </li>
            <li>
              Knowledge retention measurement: Evaluating whether students
              remember and can apply previously studied concepts after different
              intervals.
            </li>
            <li>
              Comparative assessments: Comparing learning outcomes before and
              after introducing new educational tools, while accounting for
              differences between student groups.
            </li>
            <li>
              Personalized learning analysis: Identifying individual knowledge
              gaps and examining how targeted learning materials affect
              subsequent performance.
            </li>
          </ul>
          <p className="pb-8">
            Importantly, these methods should be used responsibly. Student
            information must be protected, and learning data should support
            students and educators rather than simply classify or rank learners.
          </p>
        </section>

        <section id="equitable-educational-future" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Building a More Equitable Educational Future
          </h2>
          <p className="pb-8">
            At Bytecode, we believe educational technology should be developed
            around the actual needs of learners.
          </p>
          <p className="pb-8">
            Our work in free digital education reflects an interest in making
            learning opportunities more accessible to Mongolian students. But
            accessibility is only one part of the equation. We are also
            interested in exploring how different data measurement methods can
            improve students' preparation, strengthen knowledge retention, and
            help identify areas where additional educational support is needed.
          </p>
          <p className="pb-8">
            We believe that combining educational research, technology, and data
            science can contribute to a more responsive learning environment,
            particularly for students who have limited access to supplementary
            educational resources.
          </p>
          <p className="pb-8">
            The future of EdTech in Mongolia should not be measured by how many
            digital platforms we build or how many AI tools we introduce. It
            should be measured by how effectively these technologies help
            students understand, apply, and retain knowledge.
          </p>
          <p className="pb-8 font-semibold">
            Ultimately, better educational technology should not simply change
            where students learn. It should change how effectively they learn.
          </p>
        </section>

        <section id="research-references" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Research references used
          </h2>
          <p className="pb-8">The article draws on several relevant sources:</p>
          <ul className="list-disc pl-6 pb-8 space-y-2">
            <li>
              <a
                href="https://blogs.worldbank.org/en/education/scaling-ai-in-education-systems--lessons-from-mongolia"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1A88F8] hover:underline"
              >
                World Bank — Scaling AI in Education Systems: Lessons from
                Mongolia (July 21, 2026)
              </a>
            </li>
            <li>
              <a
                href="https://www.unesco.org/gem-report/en/2026-gem-report-country-case-studies/mongolia"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1A88F8] hover:underline"
              >
                UNESCO — 2026 Global Education Monitoring Report: Mongolia
              </a>
            </li>
            <li>
              <a
                href="https://en.moe.gov.mn/post/174756"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1A88F8] hover:underline"
              >
                Mongolian Ministry of Education — Freeing Every Mongolian Child
                from the Knowledge and Skills Gap
              </a>
            </li>
            <li>
              <a
                href="https://mongolia.un.org/en/291189-bridging-digital-divide-how-digital-community-information-workers-transforming-education"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1A88F8] hover:underline"
              >
                UNICEF — Bridging the Digital Divide in Mongolia
              </a>
            </li>
          </ul>
        </section>
      </>
    ),
  },
  "data-science-equitable-learning": {
    title:
      "Beyond Free SAT Prep: Can Data Science Make Learning More Equitable?",
    date: "12 October, 2026",
    author: "Bytecode Team",
    categories: ["News", "Education", "Data Science"],
    content: (
      <>
        <p className="pb-8">
          Making education free is a good place to start. But what happens after
          a student gains access to it?
        </p>
        <p className="pb-8">
          When we started Mori Prep, we had a simple goal: make Digital SAT
          preparation accessible to Mongolian students regardless of their
          family's financial circumstances.
        </p>
        <p className="pb-8">
          We knew that some students could afford private tutoring, preparation
          books, and structured study programs, while others had to navigate the
          process independently. We believed that students should not have to
          pay for access to the knowledge and resources they need to pursue
          higher education.
        </p>
        <p className="pb-8">So we built Mori Prep.</p>
        <p className="pb-8">
          Today, students can use our platform to practice SAT Math and Reading
          and Writing, explore preparation resources, and work toward their
          academic goals without a subscription fee.
        </p>
        <p className="pb-8">
          But building the platform has led us to another question.
        </p>
        <p className="pb-8 font-semibold">
          If two students have access to the same free resources, will they
          necessarily have the same opportunity to learn effectively?
        </p>
        <p className="pb-8">We don't think the answer is that simple.</p>

        <section id="free-resources-guidance" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Free Resources Don't Always Tell You What to Do Next
          </h2>
          <p className="pb-8">
            Imagine a student who takes a practice test and discovers that their
            Math performance needs improvement.
          </p>
          <p className="pb-8">What should they do next?</p>
          <p className="pb-8">
            Should they spend more time studying algebra? Should they review
            advanced math concepts? Should they revisit questions they answered
            incorrectly? Or should they focus on understanding why they
            repeatedly make certain mistakes?
          </p>
          <p className="pb-8">
            A student with access to an experienced tutor might receive guidance
            on these questions. A student studying independently may have to
            figure everything out alone.
          </p>
          <p className="pb-8">
            Free practice questions solve part of the problem. They give
            students something to work on.
          </p>
          <p className="pb-8">
            But students also need ways to understand their progress, identify
            weaknesses, and decide how to use their limited study time.
          </p>
          <p className="pb-8">
            For many independent learners, that process can be difficult.
          </p>
          <p className="pb-8">
            And this leads us to an important distinction:{" "}
            <strong>
              access to information is not the same as knowing how to use it
              effectively.
            </strong>
          </p>
          <p className="pb-8">
            We built Mori Prep to help address the first problem. Now we want to
            investigate how we can address the second.
          </p>
        </section>

        <section id="learning-data" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            What If We Used Learning Data to Understand Students Better?
          </h2>
          <p className="pb-8">
            Every time students practice, they generate information about their
            learning.
          </p>
          <p className="pb-8">
            A student's answers can reveal which skills they understand and
            which concepts they may need to revisit. Their practice history can
            show whether they return to difficult questions, how consistently
            they study, and which areas they spend the most time working on.
          </p>
          <p className="pb-8">
            Individually, these observations can help students reflect on their
            preparation. Across many students, they may reveal broader patterns
            that are difficult to identify by looking at individual scores
            alone.
          </p>
          <p className="pb-8">This is where data science becomes valuable.</p>
          <p className="pb-8">
            Rather than simply collecting more questions and adding more
            resources, we want to explore how educational data can help us
            understand the learning process itself.
          </p>
          <p className="pb-8">
            Which practice habits are associated with better performance?
          </p>
          <p className="pb-8">
            Which SAT skills consistently require more attention?
          </p>
          <p className="pb-8">
            Do students who review their mistakes make different kinds of
            progress from students who only complete new questions?
          </p>
          <p className="pb-8">
            Can a structured study plan help independent learners prepare more
            consistently?
          </p>
          <p className="pb-8">
            These are questions we want to investigate, not conclusions we have
            already reached.
          </p>
          <p className="pb-8">
            The purpose of learning analytics is not to turn students into
            numbers. It is to use information to make educational support more
            relevant to the people who need it.
          </p>
        </section>

        <section id="guided-learning" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            From a Question Bank to a Guided Learning Experience
          </h2>
          <p className="pb-8">
            We see several ways this research could shape the next stage of Mori
            Prep.
          </p>

          <h3 className="text-[20px] font-medium leading-[25px] tracking-[-0.3px] text-[#343433] mb-3 mt-6">
            1. Helping students understand their weaknesses
          </h3>
          <p className="pb-8">
            Instead of looking only at an overall practice score, students could
            examine their performance across specific skills and identify which
            areas deserve attention.
          </p>
          <p className="pb-8">
            A student struggling with a particular algebra concept, for example,
            could receive a more useful recommendation than a general
            instruction to study Math harder.
          </p>

          <h3 className="text-[20px] font-medium leading-[25px] tracking-[-0.3px] text-[#343433] mb-3 mt-6">
            2. Making practice more purposeful
          </h3>
          <p className="pb-8">
            A student's next study session should have a reason behind it.
          </p>
          <p className="pb-8">
            We want to explore whether recommendations based on skill-level
            performance, previous mistakes, and study goals can help students
            make better decisions about what to practice next.
          </p>
          <p className="pb-8">
            The aim is not to make studying effortless. It is to help students
            spend their effort more purposefully.
          </p>

          <h3 className="text-[20px] font-medium leading-[25px] tracking-[-0.3px] text-[#343433] mb-3 mt-6">
            3. Understanding the barriers students share
          </h3>
          <p className="pb-8">
            Learning data may also help us recognize common difficulties across
            the platform.
          </p>
          <p className="pb-8">
            If many students struggle with the same skill, that could signal an
            opportunity to create a clearer lesson or improve the explanations
            available on Mori Prep.
          </p>
          <p className="pb-8">
            If students frequently begin practicing but do not return, we should
            investigate why before assuming they simply lack motivation.
          </p>
          <p className="pb-8">
            The problem might be the study experience, competing
            responsibilities, limited internet access, or something else
            entirely.
          </p>
          <p className="pb-8">
            Data can help us identify patterns. Listening to students can help
            us understand them.
          </p>

          <h3 className="text-[20px] font-medium leading-[25px] tracking-[-0.3px] text-[#343433] mb-3 mt-6">
            4. Measuring whether our improvements work
          </h3>
          <p className="pb-8">
            We do not want to add features simply because they look impressive.
          </p>
          <p className="pb-8">
            When we introduce a new study tool or recommendation system, we want
            to examine whether it helps students engage more consistently and
            improve their understanding.
          </p>
          <p className="pb-8">
            That requires measuring outcomes, comparing results carefully, and
            being honest when a feature does not work as expected.
          </p>
          <p className="pb-8">
            A successful educational platform should not be judged only by how
            many students register. We should also ask whether students are
            getting meaningful value from using it.
          </p>
        </section>

        <section id="why-matters-mongolia" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Why This Matters for Mongolia
          </h2>
          <p className="pb-8">
            Our focus remains on Mongolian students, especially those who cannot
            afford private SAT tutoring.
          </p>
          <p className="pb-8">
            We are not suggesting that every student has the same circumstances
            or that one platform can solve every barrier to education. Students
            may face different challenges depending on their school, location,
            access to technology, and available support.
          </p>
          <p className="pb-8">
            That is precisely why we want to understand those differences rather
            than assume they do not exist.
          </p>
          <p className="pb-8">
            A student in Ulaanbaatar and a student in a rural province may use
            the same question bank but have very different study environments.
            Some students may need more targeted explanations. Others may
            benefit from a clearer study plan or resources that are easier to
            access with limited connectivity.
          </p>
          <p className="pb-8">
            Our responsibility is to investigate these needs and build
            accordingly.
          </p>
          <p className="pb-8">
            We want Mori Prep to become more than a free place to answer
            questions. We want it to become a platform that learns from how
            students use it and improves the support it provides.
          </p>
          <p className="pb-8">
            Throughout this process, student privacy must remain important.
            Learning data should be collected only when necessary, handled
            responsibly, and used to improve education—not to label students or
            publicly rank their circumstances.
          </p>
        </section>

        <section id="the-question" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            The Question We Want to Answer
          </h2>
          <p className="pb-8">
            Mori Prep began with a belief: a student's financial situation
            should not determine whether they can access high-quality SAT
            preparation.
          </p>
          <p className="pb-8">We still believe that.</p>
          <p className="pb-8">
            But we now see another question worth exploring.
          </p>
          <p className="pb-8 font-semibold">
            Can data science help make free educational resources more effective
            for the students who need them most?
          </p>
          <p className="pb-8">
            We want to investigate whether a structured, data-informed
            preparation pathway can help students study more consistently,
            identify their weaknesses more effectively, and improve their skills
            without relying on paid tutoring.
          </p>
          <p className="pb-8">
            We will need to listen to students, examine learning patterns, test
            ideas, and measure results. We may discover that some of our
            assumptions are wrong. If that happens, we want the evidence to
            change what we build.
          </p>
          <p className="pb-8">That is part of the point.</p>
          <p className="pb-8">
            We do not believe that building an educational platform means having
            every answer from the beginning. It means identifying a problem,
            developing a thoughtful solution, and continuing to learn from the
            people the solution is intended to serve.
          </p>
          <p className="pb-8">
            Bytecode began by making coding education more accessible. Mori Prep
            extended that mission to university preparation.
          </p>
          <p className="pb-8">
            Now, we want to investigate how data science can help us take the
            next step.
          </p>
          <p className="pb-8 font-semibold">
            Our goal is not simply to make learning free. It is to help make
            effective learning more accessible, too.
          </p>
          <p className="pb-8">
            Because a student's potential should not have a price tag—and the
            information needed to improve should not be reserved for those who
            can afford a tutor.
          </p>
        </section>
      </>
    ),
  },
  "closing-dsat-information-gap": {
    title: "Closing the DSAT Information Gap in Mongolia",
    date: "13 May, 2026",
    author: "Bytecode Team",
    categories: ["News", "Education"],
    content: (
      <>
        <p className="pb-8">
          There are talented students everywhere in Mongolia.
        </p>
        <p className="pb-8">
          Some live in Ulaanbaatar. Some live hundreds of kilometers away. Some
          attend expensive private schools. Others study in public schools with
          far fewer resources. Some have parents who can spend millions of
          tugriks on university preparation. Others have a laptop, an internet
          connection, and a dream.
        </p>
        <p className="pb-8">
          What separates these students is not always ability.
        </p>
        <p className="pb-8">Sometimes, it is information.</p>
        <p className="pb-8">
          For many Mongolian students preparing for the Digital SAT, even
          figuring out <strong>how to prepare</strong> can become an obstacle.
          Students often turn to Reddit, Instagram, Facebook groups, Telegram
          channels, older students, or whatever resources they can find online.
          Some buy preparation books from other students. Some enroll in
          expensive SAT preparation courses that can cost millions of Mongolian
          tugriks. Others simply do not know that official SAT preparation
          resources exist at all.
        </p>
        <p className="pb-8">
          The information is out there. But knowing that it exists, knowing
          which information to trust, and knowing how to use it effectively are
          three very different things.
        </p>
        <p className="pb-8">That is the information gap.</p>
        <p className="pb-8">And that is why we built Mori Prep.</p>

        <section id="the-hidden-price" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            The hidden price of taking the SAT
          </h2>
          <p className="pb-8">
            Preparing for the SAT can already be stressful. For an international
            student, it is only one part of a much larger process: understanding
            U.S. universities, financial aid, application requirements, essays,
            deadlines, scholarships, and standardized testing.
          </p>
          <p className="pb-8">
            In Mongolia, the problem often begins even earlier.
          </p>
          <p className="pb-8">
            A student might know that the SAT matters, but not know what score
            they should aim for.
          </p>
          <p className="pb-8">
            They might have taken a practice test, but not know what their
            weaknesses are.
          </p>
          <p className="pb-8">
            They might know they need to improve their math score, but not know
            which specific concepts are holding them back.
          </p>
          <p className="pb-8">
            They might spend months studying without ever understanding whether
            their preparation is actually working.
          </p>
          <p className="pb-8">
            And when they look for help, the easiest option can appear to be
            paying for a course.
          </p>
          <p className="pb-8">
            There is nothing inherently wrong with paid education. Good teachers
            and good preparation programs deserve to be compensated.
          </p>
          <p className="pb-8">
            But we began asking ourselves a different question:
          </p>
          <p className="pb-8 font-semibold">
            What happens to the student who simply cannot afford it?
          </p>
          <p className="pb-8">
            If a student has to spend millions of tugriks just to gain access to
            information that is fundamentally available online, then financial
            circumstances are quietly becoming an admissions advantage.
          </p>
          <p className="pb-8">We don't think that should be the case.</p>
        </section>

        <section id="information-is-free" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Information is free. So why is access so expensive?
          </h2>
          <p className="pb-8">
            Bytecode was founded in the summer of 2023 with a very simple idea.
          </p>
          <p className="pb-8">
            We wanted to make learning to code more accessible in Mongolia.
          </p>
          <p className="pb-8">
            At the time, we saw students hesitate to learn programming because
            many of the available learning opportunities came with a price tag.
            Yet the internet already contained an enormous amount of
            high-quality educational information that was freely available.
          </p>
          <p className="pb-8">We kept asking ourselves:</p>
          <p className="pb-8 font-semibold">
            If the information is already available on the internet, why should
            access to learning it depend on whether someone can afford a course?
          </p>
          <p className="pb-8">
            So Bytecode began as an open-source coding education initiative.
          </p>
          <p className="pb-8">
            The goal was never simply to build another educational website. It
            was to make knowledge easier to access.
          </p>
          <p className="pb-8">
            That same philosophy eventually brought us to standardized testing.
          </p>
          <p className="pb-8">
            We realized that the problem we had seen in coding existed in
            another form in university preparation.
          </p>
          <p className="pb-8">
            There were Mongolian students who wanted to study abroad, but many
            of them had no reliable place to begin preparing for the SAT.
          </p>
          <p className="pb-8">There was no single platform they could trust.</p>
          <p className="pb-8">There was no obvious starting point.</p>
          <p className="pb-8">
            There was no system telling them, clearly,{" "}
            <em>
              this is where you are, this is where you need to go, and this is
              what you should work on next.
            </em>
          </p>
          <p className="pb-8">So we decided to build one.</p>
        </section>

        <section id="meet-mori-prep" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Meet Mori Prep
          </h2>
          <p className="pb-8">
            Mori means <strong>horse</strong> in Mongolian.
          </p>
          <p className="pb-8">
            We chose the name because horses are intelligent, capable, and fast.
            We want Mori Prep users to become smarter and faster learners as
            they prepare for the opportunities ahead of them.
          </p>
          <p className="pb-8">
            Mori Prep is our attempt to build the SAT preparation infrastructure
            we wish more Mongolian students had access to.
          </p>
          <p className="pb-8">
            The platform currently provides a Digital SAT question bank using
            official College Board questions, alongside resources for SAT Math,
            Reading and Writing, vocabulary, SAT preparation, and the broader
            college application process.
          </p>
          <p className="pb-8">
            We are also continuing to build new features, including full-length
            practice tests, more extensive Math resources, and AI-powered
            explanations.
          </p>
          <p className="pb-8">
            But the technology itself isn't the most important part.
          </p>
          <p className="pb-8 font-semibold">
            The important part is that a student's ability to use Mori Prep
            should not depend on their family's income.
          </p>
          <p className="pb-8">
            Whether you are a student in Ulaanbaatar or studying in the
            countryside, if you have a computer and an internet connection, you
            can use the same platform.
          </p>
          <p className="pb-8">
            The gap between students should not be determined by geography.
          </p>
          <p className="pb-8">
            It shouldn't be determined by the school they attend.
          </p>
          <p className="pb-8">
            And it shouldn't be determined by how many millions of tugriks their
            family can spend on preparation.
          </p>
        </section>

        <section id="you-dont-need-to-be-rich" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            You don't need to be rich to study abroad
          </h2>
          <p className="pb-8">
            There is a perception that studying abroad, especially in the United
            States, is something reserved for wealthy families.
          </p>
          <p className="pb-8">And honestly, we understand why.</p>
          <p className="pb-8">
            The application process can look expensive and complicated from the
            outside.
          </p>
          <p className="pb-8">
            But there is another side of the story that is much less visible.
          </p>
          <p className="pb-8">
            Many universities provide substantial financial aid to international
            students, and some Mongolian students are able to attend U.S.
            universities with scholarships and financial aid covering most or
            even all of their costs.
          </p>
          <p className="pb-8">
            For a student who has never encountered that possibility before,
            simply learning that these opportunities exist can change the
            trajectory of their life.
          </p>
          <p className="pb-8">
            That is why we believe information itself can be a form of
            opportunity.
          </p>
          <p className="pb-8">
            A student cannot apply for a scholarship they do not know exists.
          </p>
          <p className="pb-8">
            They cannot prepare for the SAT if they do not know where to start.
          </p>
          <p className="pb-8">
            They cannot aim for a score if nobody has explained what they should
            be aiming for.
          </p>
          <p className="pb-8">
            And they cannot identify their weaknesses if they have no way to
            measure them.
          </p>
          <p className="pb-8">The first step is access.</p>
        </section>

        <section id="filling-the-gap" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Filling the gap with knowledge, not money
          </h2>
          <p className="pb-8">Imagine two students.</p>
          <p className="pb-8">
            One can afford millions of tugriks for private SAT preparation. They
            have teachers, books, practice materials, and someone who can tell
            them exactly what to study.
          </p>
          <p className="pb-8">The other student cannot afford any of that.</p>
          <p className="pb-8">
            The first student can fill the information gap with money.
          </p>
          <p className="pb-8">
            The second student shouldn't have to accept that the gap is
            permanent.
          </p>
          <p className="pb-8 font-semibold">
            Mori Prep is our attempt to fill that gap with an open educational
            platform instead.
          </p>
          <p className="pb-8">
            We don't want to put advertisements between students and their
            education.
          </p>
          <p className="pb-8">
            We don't want to put a subscription fee between a student and a
            practice question.
          </p>
          <p className="pb-8">
            We don't want a student's financial situation to determine how much
            of the platform they can access.
          </p>
          <p className="pb-8">That is why Mori Prep is non-profit.</p>
          <p className="pb-8">And we intend to keep it that way.</p>
        </section>

        <section id="we-are-still-at-the-beginning" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            We are still at the beginning
          </h2>
          <p className="pb-8">
            Mori Prep officially launched at the beginning of August 2026.
          </p>
          <p className="pb-8">
            Since then, around 700 students have already joined the platform,
            and students have collectively spent roughly 60 hours using its
            resources to prepare and practice.
          </p>
          <p className="pb-8">For us, those numbers are not just statistics.</p>
          <p className="pb-8">
            Every hour represents someone choosing to learn.
          </p>
          <p className="pb-8">
            Every practice question represents someone trying to get a little
            closer to their goal.
          </p>
          <p className="pb-8">
            And every student who uses Mori Prep without paying for an expensive
            preparation course is another example of what open education can
            make possible.
          </p>
          <p className="pb-8">We are still building.</p>
          <p className="pb-8">
            The question bank is growing. More practice tests are being
            integrated. More explanations and preparation resources are being
            added. The platform itself is evolving alongside the students using
            it.
          </p>
          <p className="pb-8">But the principle will remain the same.</p>
        </section>

        <section id="students-potential" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            A student's potential should not have a price tag
          </h2>
          <p className="pb-8">
            We don't know where every Mori Prep student will end up.
          </p>
          <p className="pb-8">
            Maybe some will attend universities in the United States.
          </p>
          <p className="pb-8">Maybe some will study somewhere else.</p>
          <p className="pb-8">
            Maybe some will decide that the SAT is not the path they want to
            take at all.
          </p>
          <p className="pb-8">That's okay.</p>
          <p className="pb-8">
            Our goal isn't to decide what a student should become.
          </p>
          <p className="pb-8">
            Our goal is to make sure that if a student <strong>does</strong>{" "}
            decide to pursue an opportunity, lack of money doesn't stop them
            before they even get the chance to try.
          </p>
          <p className="pb-8">
            Mongolia has students with extraordinary potential.
          </p>
          <p className="pb-8">Some are already surrounded by opportunities.</p>
          <p className="pb-8">Others are still searching for them.</p>
          <p className="pb-8">
            We believe the internet can help make that difference smaller.
          </p>
          <p className="pb-8">
            Bytecode started with coding because we believed knowledge shouldn't
            be locked behind a price tag when the knowledge itself is already
            available to everyone.
          </p>
          <p className="pb-8">
            Mori Prep is the next expression of that belief.
          </p>
          <p className="pb-8">
            We are building a bridge across the information gap.
          </p>
          <p className="pb-8">Not with money.</p>
          <p className="pb-8">With knowledge.</p>
          <p className="pb-8">
            And if all a student has is a computer, an internet connection, and
            the willingness to work hard, we want that to be enough to get
            started.
          </p>
          <p className="pb-8 font-semibold">
            Hope for the best. Work as hard as you can. And give yourself a
            chance.
          </p>
          <p className="pb-8">
            Because sometimes, the first thing standing between a student and a
            world-class education isn't ability.
          </p>
          <p className="pb-8">It's simply knowing that the door exists.</p>
        </section>
      </>
    ),
  },
  "integrating-college-board-question-bank": {
    title: "Integrating the Official College Board Question Bank",
    date: "2 April, 2026",
    author: "Bytecode Team",
    categories: ["News", "Education"],
    content: (
      <>
        <p className="pb-8">
          How we brought thousands of official Digital SAT practice questions,
          multi-stage adaptive testing logic, and curated prep resources under
          one seamless, 100% free dashboard built for student success.
        </p>

        <section id="it-started-with-one-question" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            It started with one question: What can we build around the official
            material?
          </h2>
          <p className="pb-8">
            When we started working on Mori Prep, we didn't want to create
            another collection of SAT questions.
          </p>
          <p className="pb-8">The official questions already exist.</p>
          <p className="pb-8">
            College Board provides thousands of official Digital SAT practice
            questions through its Student Question Bank, organized by section,
            domain, skill, and difficulty.
          </p>
          <p className="pb-8">The opportunity was somewhere else:</p>
          <p className="pb-8 font-semibold">
            Could we build a better way for students to practice with them?
          </p>
          <p className="pb-8">
            Instead of sending students between different resources, we wanted
            to create one environment where questions, practice, performance,
            and preparation could live together.
          </p>
          <p className="pb-8">That sounds simple.</p>
          <p className="pb-8">Building it wasn't.</p>
        </section>

        <section id="turning-thousands-of-questions" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Turning thousands of questions into a usable system
          </h2>
          <p className="pb-8">
            A large question bank is only useful when students can navigate it
            effectively.
          </p>
          <p className="pb-8">
            We built Mori Prep's question experience around the structure of the
            Digital SAT, allowing students to work with official questions while
            organizing their practice around the concepts and skills that
            matter.
          </p>
          <p className="pb-8">
            Instead of treating every question as an isolated item, each
            question becomes part of a larger learning system.
          </p>
          <p className="pb-8">
            Students can practice by section, work on specific areas, and
            progressively identify the areas where they need more attention.
          </p>
          <p className="pb-8">The goal is to reduce the friction between:</p>
          <p className="pb-8 font-semibold">"I need to practice."</p>
          <p className="pb-8 font-semibold">and</p>
          <p className="pb-8 font-semibold">
            "I know exactly what I should practice."
          </p>
        </section>

        <section id="building-the-digital-sat-experience" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Building the Digital SAT experience
          </h2>
          <p className="pb-8">
            The Digital SAT introduced a fundamentally different testing
            experience from the old paper-based SAT.
          </p>
          <p className="pb-8">
            One of the most important parts of that experience is its multistage
            adaptive structure. Each section is divided into two modules, with
            performance in the first module influencing the difficulty of the
            second.
          </p>
          <p className="pb-8">
            We wanted Mori Prep to reflect that structure rather than treating a
            practice test as a simple sequence of unrelated questions.
          </p>
          <p className="pb-8">That required building logic around:</p>
          <p className="pb-8 font-semibold">Module progression.</p>
          <p className="pb-8 font-semibold">Question selection.</p>
          <p className="pb-8 font-semibold">Difficulty.</p>
          <p className="pb-8 font-semibold">Student performance.</p>
          <p className="pb-8 font-semibold">Timing.</p>
          <p className="pb-8">
            The result is a practice architecture designed around the way the
            Digital SAT actually works.
          </p>
        </section>

        <section id="the-context-matters" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            The question isn't enough. The context matters.
          </h2>
          <p className="pb-8">
            One of our biggest design decisions was to think beyond simply
            presenting a question and four answer choices.
          </p>
          <p className="pb-8">
            A student also needs to understand where that question fits.
          </p>
          <p className="pb-8">What skill is it testing?</p>
          <p className="pb-8">How difficult is it?</p>
          <p className="pb-8">What does getting it wrong tell me?</p>
          <p className="pb-8">What should I practice next?</p>
          <p className="pb-8">
            This is why the metadata surrounding each question is just as
            important as the question itself.
          </p>
          <p className="pb-8">
            The more structured the underlying data is, the more useful the
            platform can become.
          </p>
          <p className="pb-8">
            It allows us to build better filtering, better practice sessions,
            better analytics, and eventually better recommendations.
          </p>
        </section>

        <section id="from-answers-to-weaknesses" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            From answers to weaknesses
          </h2>
          <p className="pb-8">
            Getting 7 out of 10 questions correct tells you something.
          </p>
          <p className="pb-8">
            Knowing <em>which three skills produced those mistakes</em> tells
            you much more.
          </p>
          <p className="pb-8">
            Mori Prep is designed to make that distinction possible.
          </p>
          <p className="pb-8">
            Rather than focusing only on an overall practice result, we can
            organize performance around the underlying skills and domains
            represented in the question bank.
          </p>
          <p className="pb-8">
            That gives students a more useful answer to a much more important
            question:
          </p>
          <p className="pb-8 font-semibold">What should I work on now?</p>
          <p className="pb-8">
            This is also the foundation for future features that can make
            practice increasingly personalized.
          </p>
        </section>

        <section id="why-adaptive-practice-matters" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Why adaptive practice matters
          </h2>
          <p className="pb-8">Not every student needs the same questions.</p>
          <p className="pb-8">
            A student who consistently performs well on a particular skill
            shouldn't spend all of their preparation time answering basic
            questions in that area.
          </p>
          <p className="pb-8">
            At the same time, a student struggling with a specific concept
            shouldn't be forced into increasingly difficult material without
            first addressing the underlying weakness.
          </p>
          <p className="pb-8">
            Adaptive logic gives us a framework for making practice respond to
            the student rather than forcing every student through exactly the
            same sequence.
          </p>
          <p className="pb-8">
            We're continuing to improve this system as we build more
            sophisticated ways of connecting performance with practice.
          </p>
        </section>

        <section id="one-place-for-preparation" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            One place for preparation
          </h2>
          <p className="pb-8">
            The question bank is only one part of Mori Prep.
          </p>
          <p className="pb-8">
            We've also been bringing together supplementary preparation
            materials, including resources for Math, Reading and Writing,
            vocabulary, and broader SAT preparation.
          </p>
          <p className="pb-8">
            The point isn't to collect as many resources as possible.
          </p>
          <p className="pb-8">It's to make them easier to use together.</p>
          <p className="pb-8">
            A student shouldn't have to open one resource to practice questions,
            another to review concepts, another to find vocabulary, and another
            to understand their performance.
          </p>
          <p className="pb-8">
            We're working toward one connected preparation experience.
          </p>
        </section>

        <section id="building-the-dashboard" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            Building the dashboard
          </h2>
          <p className="pb-8">
            This also changed how we approached the interface.
          </p>
          <p className="pb-8">
            Instead of designing separate pages that happen to contain different
            features, we wanted the dashboard to become the center of the
            experience.
          </p>
          <p className="pb-8">
            From there, students can move between practice and preparation
            without losing context.
          </p>
          <p className="pb-8">
            The interface is intentionally simple because the complexity should
            exist underneath the product—not in front of the student.
          </p>
          <p className="pb-8">
            A student shouldn't need to understand our database structure,
            filtering system, or adaptive algorithms.
          </p>
          <p className="pb-8">
            They should simply be able to open Mori Prep and practice.
          </p>
        </section>

        <section id="ai-explanations" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            AI explanations are the next layer
          </h2>
          <p className="pb-8">Correct and incorrect answers are useful.</p>
          <p className="pb-8">An explanation can be even more useful.</p>
          <p className="pb-8">
            We're currently working on integrating AI-powered explanations so
            that students can get additional context when they don't understand
            why an answer is correct.
          </p>
          <p className="pb-8">
            The goal isn't to replace learning with an AI-generated answer.
          </p>
          <p className="pb-8">It's to make the feedback loop faster.</p>
          <p className="pb-8 font-semibold">
            Question → attempt → mistake → explanation → understanding → another
            attempt.
          </p>
          <p className="pb-8">
            That cycle is where much of the learning happens.
          </p>
        </section>

        <section id="more-than-a-question-bank" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            More than a question bank
          </h2>
          <p className="pb-8">
            Ultimately, the project isn't about importing thousands of
            questions.
          </p>
          <p className="pb-8">
            It's about building the infrastructure around them.
          </p>
          <p className="pb-8">Official questions provide the content.</p>
          <p className="pb-8">Our systems organize that content.</p>
          <p className="pb-8">Adaptive logic makes practice responsive.</p>
          <p className="pb-8">Performance data gives context.</p>
          <p className="pb-8">Explanations provide feedback.</p>
          <p className="pb-8">The dashboard connects everything.</p>
          <p className="pb-8">
            Each part is useful independently, but the real value comes from
            making them work together.
          </p>
        </section>

        <section id="whats-next" className="pt-6">
          <h2 className="text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433] mb-4">
            What's next
          </h2>
          <p className="pb-8">The current system is only the beginning.</p>
          <p className="pb-8">
            We're continuing to work on full-length practice tests, expanded
            Math preparation, better performance analytics, AI explanations, and
            more sophisticated adaptive experiences.
          </p>
          <p className="pb-8">
            The goal is to keep moving from a platform where students{" "}
            <strong>find questions</strong> toward one where the platform helps
            students understand{" "}
            <strong>which questions they should be doing next and why</strong>.
          </p>
          <p className="pb-8">Because a great question bank is valuable.</p>
          <p className="pb-8">
            But a great learning system can do much more with it.
          </p>
          <p className="pb-8">And that's what we're building.</p>
        </section>
      </>
    ),
  },
};

export default function BlogPostPage() {
  const params = useParams();
  const postId = params.id as string;
  const post = blogPosts[postId];
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  const handleFacebookShare = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    window.open(url, "_blank", "width=600,height=400");
  };

  const handleTwitterShare = () => {
    const text = encodeURIComponent(
      post?.title || "Check out this article from Mori Prep",
    );
    const url = `https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(shareUrl)}`;
    window.open(url, "_blank", "width=600,height=400");
  };

  const handleEmailShare = () => {
    const subject = encodeURIComponent(
      post?.title || "Check out this article from Mori Prep",
    );
    const body = encodeURIComponent(
      `I thought you might be interested in this article from Mori Prep:\n\n${shareUrl}`,
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const handleCopyLink = () => {
    navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        setToastMessage("Link copied to clipboard");
        setShowToast(true);
        setTimeout(() => setShowToast(false), 2000);
      })
      .catch(() => {
        setToastMessage("Failed to copy link");
        setShowToast(true);
        setTimeout(() => setShowToast(false), 2000);
      });
  };

  const handleCopyText = () => {
    const articleText = `${post?.title}\n\n${post?.date}\n\nBy ${post?.author}\n\n${post?.categories.join(", ")}`;
    navigator.clipboard
      .writeText(articleText)
      .then(() => {
        setToastMessage("Article text copied");
        setShowToast(true);
        setTimeout(() => setShowToast(false), 2000);
      })
      .catch(() => {
        setToastMessage("Failed to copy text");
        setShowToast(true);
        setTimeout(() => setShowToast(false), 2000);
      });
  };

  if (!post) {
    return (
      <div className="min-h-screen bg-white text-neutral-medium font-sans flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-[36px] font-medium text-[#343433] mb-4">
            Post not found
          </h1>
          <Link href="/blog" className="text-[#1A88F8] hover:underline">
            Back to Blog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Script
        id="blog-post-structured-data"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post?.title,
            description: post?.title,
            datePublished: post?.date,
            url: `https://moriprep.xyz/blog/${postId}`,
            author: [
              {
                "@type": "Person",
                name: "Bilegt Amartuvshin",
                image: "https://moriprep.xyz/people/bilegt-amartuvshin.jpg",
              },
              {
                "@type": "Person",
                name: "Gundsambuu Ganzil",
                image: "https://moriprep.xyz/people/Gundsambuu.png",
              },
            ],
            publisher: {
              "@type": "Organization",
              name: "Mori Prep",
              logo: {
                "@type": "ImageObject",
                url: "https://moriprep.xyz/logo.png",
              },
            },
          }),
        }}
      />
      <main className="min-h-screen bg-white text-neutral-medium font-sans selection:bg-[#D8ECFC] selection:text-[#008cff]">
        <div className="max-w-[48rem] mx-auto px-4 sm:px-6 pt-20 sm:pt-24 py-12 sm:py-16 md:py-24">
          {/* Back Link */}
          <div className="mb-6 sm:mb-8">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-[14px] sm:text-[15px] font-medium text-[#848281] hover:text-[#343433] transition-colors group"
            >
              <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1" />
              Back to Blog
            </Link>
          </div>

          {/* Header Section */}
          <header className="mb-8 sm:mb-12">
            <div className="flex flex-wrap items-center gap-2 text-[13px] sm:text-[15px] text-[#848281] mb-4 sm:mb-6">
              <span>{post.date}</span>
              <span>by</span>
              <strong className="font-medium text-[#343433]">
                {post.author}
              </strong>
              <span className="mx-1">/</span>
              <Link
                href="/blog"
                className="hover:text-[#343433] transition-colors"
              >
                {post.categories.join(", ")}
              </Link>
            </div>
            <h1 className="text-[28px] sm:text-[32px] md:text-[44px] font-medium leading-[34px] sm:leading-[38px] md:leading-[48px] tracking-[-1.35px] text-[#343433]">
              {post.title}
            </h1>
          </header>

          {/* Article Body */}
          <article className="flex flex-col gap-4 sm:gap-6 text-[15px] sm:text-[16px] md:text-[17px] leading-[24px] sm:leading-[25px] md:leading-[26px] tracking-[-0.22px] text-[#494440]">
            {post.content}
          </article>

          {/* Footer Sharing & Metadata Section */}
          <div className="mt-12 sm:mt-16 pt-8 sm:pt-12 border-t border-[#f2f0ed] flex flex-col gap-6 sm:gap-8 text-[14px] sm:text-[15px] text-[#848281]">
            {/* Share Article */}
            <div>
              <h4 className="font-medium text-[#343433] mb-3">Share Article</h4>
              <div className="flex items-center gap-3 sm:gap-4 text-[#494440]">
                <button
                  onClick={handleFacebookShare}
                  className="p-2 bg-[#FBFAF9] rounded-full hover:bg-[#EAEAEA] transition-colors"
                  aria-label="Share on Facebook"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-4 h-4"
                  >
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
                  </svg>
                </button>
                <button
                  onClick={handleTwitterShare}
                  className="p-2 bg-[#FBFAF9] rounded-full hover:bg-[#EAEAEA] transition-colors"
                  aria-label="Share on Twitter"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-4 h-4"
                  >
                    <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"></path>
                  </svg>
                </button>
                <button
                  onClick={handleEmailShare}
                  className="p-2 bg-[#FBFAF9] rounded-full hover:bg-[#EAEAEA] transition-colors"
                  aria-label="Share via email"
                >
                  <Mail className="w-4 h-4" />
                </button>
                <button
                  onClick={handleCopyLink}
                  className="p-2 bg-[#FBFAF9] rounded-full hover:bg-[#EAEAEA] transition-colors"
                  aria-label="Copy link"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Resources */}
            <div>
              <h4 className="font-medium text-[#343433] mb-2">Resources</h4>
              <button
                onClick={handleCopyText}
                className="text-[#1A88F8] hover:underline inline-flex items-center gap-1.5 text-sm"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Text
              </button>
            </div>

            {/* About Mori Prep */}
            <div>
              <h4 className="font-medium text-[#343433] mb-2">
                About Mori Prep
              </h4>
              <p className="leading-[22px] text-sm sm:text-base">
                Mori Prep is a non-profit open education initiative by{" "}
                <a
                  href="https://bytecode.mn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1A88F8] hover:underline"
                >
                  Bytecode
                </a>{" "}
                dedicated to making Digital SAT, IELTS, and national entrance
                examination preparation accessible to every student in Mongolia.
              </p>
            </div>

            {/* About Bytecode */}
            <div>
              <h4 className="font-medium text-[#343433] mb-2">
                About Bytecode
              </h4>
              <p className="leading-[22px] text-sm sm:text-base">
                Bytecode was founded in 2023 to make learning to code more
                accessible in Mongolia through open-source education
                initiatives. Mori Prep extends this mission to university
                preparation, ensuring financial status never stands between a
                Mongolian student and world-class higher education.
              </p>
            </div>
          </div>

          {/* Toast Notification */}
          {showToast && (
            <div className="fixed bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 bg-black/90 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg z-200">
              {toastMessage}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
