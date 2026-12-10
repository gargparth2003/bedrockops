import {test,expect} from "@playwright/test";
test("landing and console navigation",async({page})=>{await page.goto("/");await expect(page.getByRole("heading",{name:/Right Model/})).toBeVisible();await page.getByRole("link",{name:"Launch console"}).first().click();await expect(page.getByRole("heading",{name:"Operations overview"})).toBeVisible()});
test("advisor reacts to impossible modality",async({page})=>{await page.goto("/console/advisor");await page.getByLabel("Image input required").check();await expect(page.getByText("No feasible recommendation")).toBeVisible()});
test("model catalog filters",async({page})=>{await page.goto("/console/models");await page.getByLabel(/Search/).fill("NVIDIA");await expect(page.getByText("Nemotron Nano 9B v2")).toBeVisible()});
test("application demo routes",async({page})=>{await page.goto("/console/applications/e-commerce-website");await page.getByRole("button",{name:"Route request"}).click();await expect(page.getByText("Routing result")).toBeVisible()});
test("security center discloses simulation",async({page})=>{await page.goto("/console/security");await expect(page.getByText(/Guardrails is not active/)).toBeVisible()});
