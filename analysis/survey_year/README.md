# Customer sentiment, all of 2026

`analyze_year.py RAWDIR` reads the monthly CF&R Core Products exports (`01.xlsx` ... `10.xlsx`, one per month
of 2026, November excluded; download from the Drive folder 1ylO54NRczqWHOI1zP2fNAzuWOUFGm21Y) and writes
`year_survey.json`: HSIA (ServProduct 1) respondents, NPS, reliability fair or poor, the keyword themes behind
a fair or poor rating (V3 verbatim), negative verbatim share, customers at risk and unresolved issues; TV
(ServProduct 2) respondents, negative verbatim share and the TV issues described. It reuses the classifiers of
`analysis/hsia/analyze_hsia_survey.py` and `analysis/tv/analyze_survey.py`. The JSON is pasted into
`YEAR_SURVEY` in `site/App.jsx` (top 5 reasons and issues are ranked by their average across the year).
Gaps: April (file over the Drive connector's 10 MB download limit) and, for verbatim and rating measures, July
(the extract has no verbatims or rating). Raw files hold PII and are never committed.
