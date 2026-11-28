import React, { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import {
  Accordion,
  Alert,
  Button,
  Heading,
  Link,
  ProgressBar,
  SideNav,
  SideNavItem,
  StepIndicator,
  Text,
} from "@hubspot/ui-extensions";

import { Wizard } from "./Wizard.jsx";
import { OnboardingChecklist } from "./OnboardingChecklist.jsx";

const STEPS = [
  { id: "basics", title: "Basics", render: () => <Text>Step 1 body</Text> },
  { id: "details", title: "Details", optional: true, render: () => <Text>Step 2 body</Text> },
  { id: "review", title: "Review", render: () => <Text>Step 3 body</Text> },
];

const render = (node) => {
  const renderer = createRenderer("crm.record.tab");
  renderer.render(node);
  return renderer;
};

const footerButton = (renderer, label) =>
  renderer.findAll(Button).find((button) => button.text === label);

const bodyText = (renderer) => renderer.findAll(Text).map((t) => t.text);

describe("Wizard — vertical SideNav", () => {
  it("renders native SideNav / SideNavItem with status dots and optional badge", () => {
    const renderer = render(<Wizard steps={STEPS} sideNavProps={{ headingText: "Setup" }} />);

    const sideNav = renderer.find(SideNav);
    expect(sideNav.props.value).toBe("basics");
    expect(sideNav.props.headingText).toBe("Setup");
    expect(sideNav.props["aria-label"]).toBe("Steps");

    const items = renderer.findAll(SideNavItem);
    expect(items.map((item) => item.props.title)).toEqual(["Basics", "Details", "Review"]);
    expect(items[0].props.active).toBe(true);
    expect(items[0].props.statusDot).toBe("info");
    expect(items[1].props.statusDot).toBe("default");
    expect(items[1].props.count).toBe("Optional");
    // Linear: nothing after the current step is reachable yet.
    expect(items[1].props.disabled).toBe(true);
    expect(items[2].props.disabled).toBe(true);
    expect(renderer.maybeFind(StepIndicator)).toBeNull();
  });

  it("flattens ReactNode step titles to strings for the native nav", () => {
    const renderer = render(
      <Wizard
        steps={[
          { id: "a", title: <>Import <Text inline>contacts</Text></>, render: () => null },
          { id: "b", render: () => null },
        ]}
      />
    );
    const items = renderer.findAll(SideNavItem);
    expect(items[0].props.title).toBe("Import contacts");
    expect(items[1].props.title).toBe("b");
  });

  it("navigates via SideNavItem clicks when jump-ahead is allowed", () => {
    const onStepChange = vi.fn();
    const renderer = render(<Wizard steps={STEPS} allowJumpAhead onStepChange={onStepChange} />);

    renderer.findAll(SideNavItem)[2].trigger("onClick");
    expect(onStepChange).toHaveBeenCalledWith("review", 2);
    expect(renderer.find(SideNav).props.value).toBe("review");
    expect(bodyText(renderer)).toContain("Step 3 body");
  });

  it("ignores clicks on unreachable steps", () => {
    const onStepChange = vi.fn();
    const renderer = render(<Wizard steps={STEPS} onStepChange={onStepChange} />);
    renderer.findAll(SideNavItem)[2].trigger("onClick");
    expect(onStepChange).not.toHaveBeenCalled();
    expect(renderer.find(SideNav).props.value).toBe("basics");
  });

  it("marks completed steps with a success dot and lets optional steps be skipped", () => {
    const renderer = render(<Wizard steps={STEPS} />);
    footerButton(renderer, "Next").trigger("onClick");

    const items = renderer.findAll(SideNavItem);
    expect(items[0].props.statusDot).toBe("success");
    expect(items[1].props.active).toBe(true);
    // "details" is optional, so "review" is reachable without completing it.
    expect(items[2].props.disabled).toBe(false);
  });
});

describe("Wizard — horizontal StepIndicator", () => {
  it("renders the native StepIndicator with string step names and pass-through props", () => {
    const renderer = render(
      <Wizard
        steps={STEPS}
        orientation="horizontal"
        allowJumpAhead
        stepIndicatorProps={{ variant: "compact" }}
      />
    );
    const indicator = renderer.find(StepIndicator);
    expect(indicator.props.stepNames).toEqual(["Basics", "Details", "Review"]);
    expect(indicator.props.currentStep).toBe(0);
    expect(indicator.props.variant).toBe("compact");
    expect(renderer.maybeFind(SideNav)).toBeNull();

    indicator.trigger("onClick", 1);
    expect(renderer.find(StepIndicator).props.currentStep).toBe(1);
  });

  it("hides all navigation with showStepNav={false}", () => {
    const renderer = render(<Wizard steps={STEPS} showStepNav={false} />);
    expect(renderer.maybeFind(SideNav)).toBeNull();
    expect(renderer.maybeFind(StepIndicator)).toBeNull();
    expect(bodyText(renderer)).toContain("Step 1 body");
  });
});

describe("Wizard — gating, values, completion", () => {
  it("blocks Next with an inline error Alert until validate passes", () => {
    let ctxRef;
    const steps = [
      {
        id: "email",
        title: "Email",
        render: (ctx) => {
          ctxRef = ctx;
          return <Text>{ctx.values.email || "empty"}</Text>;
        },
        validate: ({ values }) => (values.email ? true : "Email is required."),
      },
      { id: "done", title: "Done", render: () => <Text>Finished step</Text> },
    ];
    const onStepChange = vi.fn();
    const renderer = render(<Wizard steps={steps} onStepChange={onStepChange} />);

    footerButton(renderer, "Next").trigger("onClick");
    const alert = renderer.find(Alert);
    expect(alert.props.variant).toBe("error");
    expect(alert.props.title).toBe("Can't continue yet");
    expect(alert.text).toContain("Email is required.");
    expect(onStepChange).not.toHaveBeenCalled();

    ctxRef.setValues({ email: "a@b.co" });
    footerButton(renderer, "Next").trigger("onClick");
    expect(onStepChange).toHaveBeenCalledWith("done", 1);
    expect(renderer.maybeFind(Alert)).toBeNull();
  });

  it("fires onComplete with the values bag when Finish passes on the last step", () => {
    const onComplete = vi.fn();
    const onValuesChange = vi.fn();
    let ctxRef;
    const steps = [
      { id: "one", title: "One", render: (ctx) => { ctxRef = ctx; return null; } },
      { id: "two", title: "Two", render: (ctx) => { ctxRef = ctx; return null; } },
    ];
    const renderer = render(
      <Wizard
        steps={steps}
        defaultValues={{ plan: "pro" }}
        onValuesChange={onValuesChange}
        onComplete={onComplete}
        labels={{ finish: "Create" }}
      />
    );

    ctxRef.setValues({ seats: 5 });
    expect(onValuesChange).toHaveBeenLastCalledWith({ plan: "pro", seats: 5 });
    footerButton(renderer, "Next").trigger("onClick");

    ctxRef.setValues((prev) => ({ ...prev, seats: 7 }));
    const finish = footerButton(renderer, "Create");
    expect(finish.props.variant).toBe("primary");
    finish.trigger("onClick");
    expect(onComplete).toHaveBeenCalledWith({ plan: "pro", seats: 7 });
  });

  it("disables Back on the first step and moves back without validation", () => {
    const renderer = render(
      <Wizard
        steps={[
          { id: "a", title: "A", render: () => <Text>A body</Text> },
          { id: "b", title: "B", render: () => <Text>B body</Text>, validate: () => "never" },
        ]}
        defaultStep="b"
      />
    );
    expect(bodyText(renderer)).toContain("B body");
    const back = footerButton(renderer, "Back");
    expect(back.props.disabled).toBe(false);
    back.trigger("onClick");
    expect(bodyText(renderer)).toContain("A body");
    expect(footerButton(renderer, "Back").props.disabled).toBe(true);
  });

  it("renders the step header and hides it with showStepHeader={false}", () => {
    const steps = [{ id: "a", title: "Account", description: "Who owns it", render: () => null }];
    expect(render(<Wizard steps={steps} />).find(Heading).text).toBe("Account");
    expect(render(<Wizard steps={steps} showStepHeader={false} />).maybeFind(Heading)).toBeNull();
  });

  it("supports renderFooter with the extended context", () => {
    const renderFooter = vi.fn(({ isFirst, isLast, goNext }) => (
      <Button onClick={goNext}>{isLast ? "Custom finish" : isFirst ? "Custom first" : "Custom"}</Button>
    ));
    const renderer = render(<Wizard steps={STEPS} renderFooter={renderFooter} />);
    expect(renderFooter.mock.calls[0][0]).toMatchObject({
      isFirst: true,
      isLast: false,
      error: null,
      stepId: "basics",
      labels: expect.objectContaining({ next: "Next" }),
    });
    footerButton(renderer, "Custom first").trigger("onClick");
    expect(footerButton(renderer, "Custom")).toBeTruthy();
  });

  it("returns null for an empty steps array", () => {
    const renderer = render(<Wizard steps={[]} />);
    expect(renderer.maybeFind(SideNav)).toBeNull();
    expect(renderer.maybeFind(Button)).toBeNull();
  });
});

describe("Wizard — controlled step", () => {
  it("follows the controlled `step` prop and reports transitions", () => {
    const changes = [];
    const Controlled = () => {
      const [step, setStep] = useState("details");
      return (
        <Wizard
          steps={STEPS}
          step={step}
          onStepChange={(id, index) => {
            changes.push([id, index]);
            setStep(id);
          }}
        />
      );
    };
    const renderer = render(<Controlled />);
    expect(renderer.find(SideNav).props.value).toBe("details");
    footerButton(renderer, "Next").trigger("onClick");
    expect(changes).toEqual([["review", 2]]);
    expect(renderer.find(SideNav).props.value).toBe("review");
  });

  it("does not advance when the parent ignores onStepChange", () => {
    const onStepChange = vi.fn();
    const renderer = render(<Wizard steps={STEPS} step={0} onStepChange={onStepChange} />);
    footerButton(renderer, "Next").trigger("onClick");
    expect(onStepChange).toHaveBeenCalledWith("details", 1);
    expect(renderer.find(SideNav).props.value).toBe("basics");
  });
});

describe("OnboardingChecklist", () => {
  const ITEMS = [
    { id: "connect", title: "Connect calendar", done: true, action: { label: "Reconnect", onClick: () => {} } },
    {
      id: "import",
      title: "Import contacts",
      description: "CSV or CRM sync",
      done: false,
      action: { label: "Import", onClick: vi.fn() },
    },
    { id: "invite", title: "Invite team", done: false },
  ];

  it("renders the ProgressBar headline from done / total", () => {
    const renderer = render(<OnboardingChecklist title="Getting started" items={ITEMS} />);
    const bar = renderer.find(ProgressBar);
    expect(bar.props.value).toBe(1);
    expect(bar.props.maxValue).toBe(3);
    expect(bar.props.valueDescription).toBe("1 of 3 complete");
    expect(bar.props["aria-label"]).toBe("Getting started");
    expect(renderer.find(Heading).text).toBe("Getting started");
  });

  it("hides the progress bar with progress={false} and for empty lists", () => {
    expect(render(<OnboardingChecklist items={ITEMS} progress={false} />).maybeFind(ProgressBar)).toBeNull();
    expect(render(<OnboardingChecklist items={[]} />).maybeFind(ProgressBar)).toBeNull();
  });

  it("shows actions on incomplete rows only, unless showCompletedActions", () => {
    const renderer = render(<OnboardingChecklist items={ITEMS} />);
    const labels = renderer.findAll(Button).map((b) => b.text);
    expect(labels).toEqual(["Import"]);

    renderer.findAll(Button)[0].trigger("onClick");
    expect(ITEMS[1].action.onClick).toHaveBeenCalled();

    const withCompleted = render(<OnboardingChecklist items={ITEMS} showCompletedActions />);
    expect(withCompleted.findAll(Button).map((b) => b.text)).toEqual(["Reconnect", "Import"]);
  });

  it("renders clickable titles as native Buttons (never href-less Links)", () => {
    const onItemClick = vi.fn();
    const renderer = render(<OnboardingChecklist items={ITEMS} onItemClick={onItemClick} />);
    expect(renderer.maybeFind(Link)).toBeNull();

    const title = renderer.findAll(Button).find((b) => b.text === "Invite team");
    expect(title.props.variant).toBe("transparent");
    title.trigger("onClick");
    expect(onItemClick).toHaveBeenCalledWith(expect.objectContaining({ id: "invite" }));
  });

  it("renders a real Link for items with href", () => {
    const renderer = render(
      <OnboardingChecklist
        items={[{ id: "docs", title: "Read the docs", href: "https://example.com/docs" }]}
        onItemClick={() => {}}
      />
    );
    expect(renderer.find(Link).props.href).toBe("https://example.com/docs");
  });

  it("collapsible mode: string Accordion title with progress, description in the body", () => {
    const renderer = render(
      <OnboardingChecklist
        collapsible
        title={<>Set up <Text inline>your portal</Text></>}
        description="Five minutes, tops."
        items={ITEMS}
      />
    );
    const accordion = renderer.find(Accordion);
    expect(accordion.props.title).toBe("Set up your portal (1/3)");
    expect(accordion.props.defaultOpen).toBe(true);
    expect(bodyText(renderer)).toContain("Five minutes, tops.");
    expect(renderer.find(ProgressBar)).toBeTruthy();
  });

  it("collapsible mode defaults closed when everything is done, and honors defaultOpen", () => {
    const done = ITEMS.map((item) => ({ ...item, done: true }));
    expect(render(<OnboardingChecklist collapsible items={done} />).find(Accordion).props).toMatchObject({
      title: "Getting started (3/3)",
      defaultOpen: false,
    });
    expect(
      render(<OnboardingChecklist collapsible defaultOpen items={done} />).find(Accordion).props.defaultOpen
    ).toBe(true);
  });

  it("supports label overrides", () => {
    const renderer = render(
      <OnboardingChecklist
        collapsible
        items={ITEMS}
        labels={{
          defaultTitle: "Setup",
          accordionTitle: (title, d, t) => `${title}: ${d}/${t}`,
          progress: (d, t) => `${t - d} left`,
        }}
      />
    );
    expect(renderer.find(Accordion).props.title).toBe("Setup: 1/3");
    expect(renderer.find(ProgressBar).props.valueDescription).toBe("2 left");
  });
});
