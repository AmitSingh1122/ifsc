interface PagesContext {
  params: { route?: string[] };
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const route = (context.params.route || []).join("/");

  if (route === "stats") {
    return Response.json({
      totalBranches: 183214,
      totalBanks: 1349,
      totalStates: 43,
      status: "Edge Active",
      isExcelLoaded: false,
    });
  }

  if (route === "banks") {
    return Response.json({ banks: [], count: 0, isExcelLoaded: false });
  }

  if (route === "states") {
    return Response.json({ states: [] });
  }

  if (route === "districts") {
    return Response.json({ districts: [] });
  }

  if (route === "branches") {
    return Response.json({ branches: [] });
  }

  return Response.json({ error: "Unknown db route" }, { status: 404 });
}
