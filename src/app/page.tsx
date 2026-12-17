import WorkloadForm from "@/components/WorkloadForm";

export default function Home() {
  return (
    <>
      <section className="intro on-desk">
        <div className="shell">
          <h1>See what your LLM bill should be</h1>
          <p>
            Enter what you run today. Rebill re-issues the bill with every saving itemised, priced
            from published list prices. No account, no email to see the result.
          </p>
        </div>
      </section>
      <WorkloadForm />
    </>
  );
}
