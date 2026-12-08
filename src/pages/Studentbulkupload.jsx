import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { studentsAPI } from "../api/endpoints";
import { Button } from "../components/ui/Button";
import { parseCsv, toCsv, dateIssue, findMatches, fetchAllStudents, describeStudent } from "../lib/duplicates";

const REQUIRED = ["first_name", "last_name", "date_of_birth", "gender", "class_level"];

export function StudentBulkUpload() {
    const navigate = useNavigate();
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [processingStatus, setProcessingStatus] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [uploadResults, setUploadResults] = useState(null);
    // Pre-upload check: which rows are new, which match existing students, which dates are unclear
    const [check, setCheck] = useState(null);
    const [checking, setChecking] = useState(false);
    const [includeMatches, setIncludeMatches] = useState(false);
    const [datesConfirmed, setDatesConfirmed] = useState(false);

    const analyse = async (selected) => {
        setChecking(true);
        setCheck(null);
        setIncludeMatches(false);
        setDatesConfirmed(false);
        try {
            const { headers, rows } = parseCsv(await selected.text());
            const missingColumns = REQUIRED.filter((h) => !headers.includes(h));
            let existing = [], lookupFailed = false;
            try {
                existing = await fetchAllStudents((params) => studentsAPI.list(params));
            } catch {
                lookupFailed = true;
            }
            const matches = findMatches(rows, existing);
            const dates = rows.map((r) => dateIssue(r.date_of_birth));
            setCheck({ headers, rows, matches, dates, missingColumns, lookupFailed });
        } catch {
            setError("Could not read this file. Save it from Excel as CSV (UTF-8) and try again.");
        } finally {
            setChecking(false);
        }
    };

    const rowName = (r) => `${r.first_name} ${r.last_name}`.trim();
    const sendIdx = check ? check.rows.map((_, i) => i).filter((i) => includeMatches || check.matches[i].length === 0) : [];
    const matchedIdx = check ? check.rows.map((_, i) => i).filter((i) => check.matches[i].length > 0) : [];
    const ambiguousIdx = check ? sendIdx.filter((i) => check.dates[i] === "ambiguous") : [];
    const badDateIdx = check ? sendIdx.filter((i) => check.dates[i] === "invalid" || check.dates[i] === "missing") : [];
    const blocked = !check || checking || check.missingColumns.length > 0 || sendIdx.length === 0 ||
        badDateIdx.length > 0 || (ambiguousIdx.length > 0 && !datesConfirmed);

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        // Windows often labels CSV files as Excel files, so accept anything named .csv
        if (selectedFile && (selectedFile.type === "text/csv" || /\.csv$/i.test(selectedFile.name))) {
            setFile(selectedFile);
            setError("");
            setSuccess("");
            setUploadResults(null);
            setUploadProgress(0);
            setProcessingStatus("");
            analyse(selectedFile);
        } else {
            setCheck(null);
            setError("Please select a valid CSV file");
            setFile(null);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!file) {
            setError("Please select a CSV file");
            return;
        }
        if (blocked) return;

        setLoading(true);
        setError("");
        setSuccess("");
        setUploadResults(null);
        setUploadProgress(0);
        setProcessingStatus("Uploading file...");

        // Send only the rows being added: students already in the system are left out
        const toSend = new File([toCsv(check.headers, sendIdx.map((i) => check.rows[i]))], file.name, { type: "text/csv" });
        const formData = new FormData();
        formData.append("file", toSend);

        try {
            // Create axios request with progress tracking
            const response = await studentsAPI.bulkUpload(formData, {
                onUploadProgress: (progressEvent) => {
                    const percentCompleted = Math.round(
                        (progressEvent.loaded * 100) / progressEvent.total
                    );
                    setUploadProgress(percentCompleted);

                    if (percentCompleted === 100) {
                        setProcessingStatus("Processing students... Please wait.");
                    }
                }
            });

            setUploadProgress(100);
            setProcessingStatus("Complete!");
            setSuccess(` Successfully uploaded ${response.data.created} students!`);
            setUploadResults(response.data);
            setFile(null);
            setCheck(null);
            // Reset file input
            document.getElementById("csv-file").value = "";
        } catch (err) {

            const errorMsg = err.response?.data?.error ||
                err.response?.data?.detail ||
                "Failed to upload students. Please check the CSV format and try again.";
            setError(errorMsg);
            if (err.response?.data?.errors) {
                setUploadResults({ errors: err.response.data.errors });
            }
            setUploadProgress(0);
            setProcessingStatus("");
        } finally {
            setLoading(false);
        }
    };

    const downloadTemplate = () => {
        const csvContent = "first_name,middle_name,last_name,date_of_birth,gender,email,phone_number,class_level,parent_name,parent_email,parent_phone,address,state_of_origin,local_govt_area\n" +
            "John,Paul,Doe,2010-05-15,M,john@example.com,08012345678,JSS1,Mr. Doe,parent@example.com,08098765432,123 Main St,Lagos,Ikeja\n" +
            "Jane,Mary,Smith,2011-03-20,F,jane@example.com,08087654321,JSS1,Mrs. Smith,parent2@example.com,08087654322,456 Oak Ave,Ogun,Abeokuta";

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'students_template.csv');
        document.body.appendChild(link);
        link.click();
        link.remove();
    };

    return (
        <div className="max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold text-gray-900 mb-6">
                Bulk upload students
            </h1>
            <p className="text-sm text-gray-600 -mt-4 mb-6">Add many students at once from a spreadsheet saved as CSV. Download the template, fill one row per student, then upload it.</p>

            {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">
                    {error}
                </div>
            )}

            {success && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg">
                    {success}
                </div>
            )}

            {/* Upload Progress Bar */}
            {loading && (
                <div className="mb-6 bg-white rounded-2xl p-6 shadow-lg">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-gray-700">
                                {processingStatus}
                            </span>
                            <span className="text-sm font-bold text-blue-600">
                                {uploadProgress}%
                            </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
                            <div
                                className="bg-brand h-4 rounded-full transition-all duration-300 ease-out flex items-center justify-end pr-2"
                                style={{ width: `${uploadProgress}%` }}
                            >
                                {uploadProgress > 10 && (
                                    <span className="text-xs font-bold text-white">
                                        {uploadProgress}%
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
                            <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <span>Please wait, do not close this page</span>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Upload Form */}
                <div className="bg-white rounded-2xl p-8 shadow-lg">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">
                         Upload the CSV file
                    </h2>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                CSV file <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="csv-file"
                                type="file"
                                accept=".csv"
                                onChange={handleFileChange}
                                disabled={loading}
                                className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                            {file && !loading && (
                                <p className="mt-2 text-sm text-green-600">
                                     Selected: {file.name} ({(file.size / 1024).toFixed(2)} KB)
                                </p>
                            )}
                            {checking && <p className="mt-3 text-sm text-gray-600">Checking the file against students already in the system…</p>}
                            {check && !checking && (
                                <div className="mt-4 space-y-3" aria-live="polite">
                                    {check.missingColumns.length > 0 && (
                                        <div className="p-4 rounded-xl border-2 border-red-300 bg-red-50 text-red-800 text-sm">
                                            <b>Missing columns:</b> {check.missingColumns.join(", ")}. Use the template so every required column is there.
                                        </div>
                                    )}
                                    <div className="p-4 rounded-xl border-2 border-green-200 bg-green-50 text-green-800 text-sm">
                                        <b>{sendIdx.length}</b> of {check.rows.length} student{check.rows.length === 1 ? "" : "s"} in this file will be added.
                                    </div>
                                    {check.lookupFailed && (
                                        <div className="p-4 rounded-xl border-2 border-amber-300 bg-amber-50 text-amber-900 text-sm">
                                            Could not check for students already in the system. Search the student list for these names before uploading.
                                        </div>
                                    )}
                                    {matchedIdx.length > 0 && (
                                        <div className="p-4 rounded-xl border-2 border-amber-300 bg-amber-50 text-amber-900 text-sm">
                                            <p><b>{matchedIdx.length} already in the system</b> (same name){includeMatches ? "" : ": these rows will be skipped"}.</p>
                                            <ul className="mt-2 list-disc pl-5 space-y-1 max-h-48 overflow-y-auto">
                                                {matchedIdx.map((i) => (
                                                    <li key={i}>Row {i + 2}: {rowName(check.rows[i])} (born {check.rows[i].date_of_birth || "?"}) matches {check.matches[i].map(describeStudent).join("; ")}</li>
                                                ))}
                                            </ul>
                                            <label className="mt-3 flex items-start gap-2">
                                                <input type="checkbox" className="mt-1" checked={includeMatches} onChange={(e) => setIncludeMatches(e.target.checked)} />
                                                <span>Upload these rows anyway. Only tick this if they are <b>different students</b> who share a name.</span>
                                            </label>
                                        </div>
                                    )}
                                    {badDateIdx.length > 0 && (
                                        <div className="p-4 rounded-xl border-2 border-red-300 bg-red-50 text-red-800 text-sm">
                                            <p><b>Fix these dates of birth</b> before uploading (write them as YYYY-MM-DD, e.g. 2013-05-15):</p>
                                            <ul className="mt-2 list-disc pl-5">{badDateIdx.map((i) => <li key={i}>Row {i + 2}: {rowName(check.rows[i])}: "{check.rows[i].date_of_birth}"</li>)}</ul>
                                        </div>
                                    )}
                                    {ambiguousIdx.length > 0 && (
                                        <div className="p-4 rounded-xl border-2 border-amber-300 bg-amber-50 text-amber-900 text-sm">
                                            <p><b>{ambiguousIdx.length} date{ambiguousIdx.length === 1 ? "" : "s"} could be read two ways</b> (e.g. 03/01/2014 is 3 January or 1 March). They will be read as <b>day/month/year</b>.</p>
                                            <ul className="mt-2 list-disc pl-5 max-h-40 overflow-y-auto">{ambiguousIdx.map((i) => <li key={i}>Row {i + 2}: {rowName(check.rows[i])}: {check.rows[i].date_of_birth}</li>)}</ul>
                                            <label className="mt-3 flex items-start gap-2">
                                                <input type="checkbox" className="mt-1" checked={datesConfirmed} onChange={(e) => setDatesConfirmed(e.target.checked)} />
                                                <span>I have checked: these dates are written <b>day/month/year</b>.</span>
                                            </label>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex gap-4">
                            <Button
                                type="submit"
                                loading={loading}
                                disabled={!file || loading || blocked}
                                className="flex-1"
                            >
                                {loading ? `Uploading... ${uploadProgress}%` : check && !checking ? `Upload ${sendIdx.length} student${sendIdx.length === 1 ? '' : 's'}` : 'Upload students'}
                            </Button>
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => navigate("/students")}
                                disabled={loading}
                                className="flex-1"
                            >
                                Cancel
                            </Button>
                        </div>
                    </form>
                </div>

                {/* Instructions */}
                <div className="bg-white rounded-2xl p-8 shadow-lg">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">
                         Instructions
                    </h2>

                    <div className="space-y-4 text-gray-700">
                        <div>
                            <h3 className="font-bold mb-2"> CSV columns</h3>
                            <ul className="list-disc list-inside space-y-1 text-sm">
                                <li>first_name (required)</li>
                                <li>middle_name (optional)</li>
                                <li>last_name (required)</li>
                                <li>date_of_birth (YYYY-MM-DD, required)</li>
                                <li>gender (M or F, required)</li>
                                <li>email (optional but recommended)</li>
                                <li>phone_number (optional)</li>
                                <li>class_level (e.g., JSS1, SS2, required)</li>
                                <li>parent_name (optional)</li>
                                <li>parent_email (optional)</li>
                                <li>parent_phone (optional)</li>
                                <li>address (optional)</li>
                                <li>state_of_origin (optional)</li>
                                <li>local_govt_area (optional)</li>
                            </ul>
                        </div>

                        <div className="bg-yellow-50 p-3 rounded-lg">
                            <h3 className="font-bold mb-2 text-yellow-800"> Before you upload</h3>
                            <ul className="list-disc list-inside space-y-1 text-sm text-yellow-700">
                                <li>The first row must be the column headings</li>
                                <li><strong>DO NOT</strong> include admission_number (auto-generated)</li>
                                <li>Class levels must exist in system (JSS1-JSS3, SS1-SS3)</li>
                                <li>Date format: YYYY-MM-DD (e.g., 2010-05-15) is safest. DD/MM/YYYY also works; dates that could be read two ways are checked before upload</li>
                                <li>Gender: M (Male) or F (Female)</li>
                                <li>Multiple students can share same email</li>
                                <li>File encoding: UTF-8</li>
                            </ul>
                        </div>

                        <Button
                            variant="outline"
                            onClick={downloadTemplate}
                            disabled={loading}
                            className="w-full"
                        >
                             Download template
                        </Button>
                    </div>
                </div>
            </div>

            {/* Upload results */}
            {uploadResults && (
                <div className="mt-6 bg-white rounded-2xl p-8 shadow-lg">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">
                         Upload results
                    </h2>

                    {uploadResults.created !== undefined && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div className="bg-green-50 p-4 rounded-xl">
                                <p className="text-green-600 font-semibold">Created</p>
                                <p className="text-3xl font-bold text-green-700">
                                    {uploadResults.created || 0}
                                </p>
                            </div>
                            <div className="bg-blue-50 p-4 rounded-xl">
                                <p className="text-blue-600 font-semibold">Updated</p>
                                <p className="text-3xl font-bold text-blue-700">
                                    {uploadResults.updated || 0}
                                </p>
                            </div>
                            <div className="bg-red-50 p-4 rounded-xl">
                                <p className="text-red-600 font-semibold">Failed</p>
                                <p className="text-3xl font-bold text-red-700">
                                    {uploadResults.failed || uploadResults.errors?.length || 0}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Created Students with Credentials */}
                    {uploadResults.created_students && uploadResults.created_students.length > 0 && (
                        <div className="mb-6">
                            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                                 Students added. Save these sign-in details now; they will not be shown again.
                                <span className="text-sm font-normal text-red-600">
                                    (Passwords shown only once!)
                                </span>
                            </h3>
                            <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4 mb-4">
                                <p className="text-yellow-800 text-sm">
                                     <strong>Important:</strong> Copy or screenshot these credentials now! Passwords won't be shown again.
                                </p>
                            </div>
                            <div className="space-y-2 max-h-96 overflow-y-auto">
                                {uploadResults.created_students.map((student, index) => (
                                    <div
                                        key={index}
                                        className="bg-green-50 p-4 rounded-lg border-2 border-green-200"
                                    >
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                                            <div>
                                                <span className="font-semibold text-gray-700">Name:</span>{' '}
                                                <span className="text-gray-900">{student.full_name}</span>
                                            </div>
                                            <div>
                                                <span className="font-semibold text-gray-700">Admission no:</span>{' '}
                                                <span className="text-blue-700 font-mono font-bold">{student.admission_number}</span>
                                            </div>
                                            <div>
                                                <span className="font-semibold text-gray-700">Password:</span>{' '}
                                                <span className="text-green-700 font-mono font-bold">{student.password}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Errors */}
                    {uploadResults.errors && uploadResults.errors.length > 0 && (
                        <div>
                            <h3 className="font-bold text-gray-900 mb-4">Errors:</h3>
                            <div className="space-y-2 max-h-96 overflow-y-auto">
                                {uploadResults.errors.map((error, index) => {
                                    // Parse Django validation errors into human-readable messages
                                    let readableError = error.error || '';
                                    
                                    // Convert "Validation failed: {'field': [ErrorDetail(...)]}" to readable text
                                    readableError = readableError
                                        .replace(/Validation failed:\s*/gi, '')
                                        .replace(/\{/g, '').replace(/\}/g, '')
                                        .replace(/\[ErrorDetail\(string='([^']+)',\s*code='[^']+'\)\]/g, '$1')
                                        .replace(/'([^']+)':\s*/g, '$1: ')
                                        .replace(/ErrorDetail\(string='([^']+)',\s*code='[^']+'\)/g, '$1');
                                    
                                    // Map field names to friendly names
                                    readableError = readableError
                                        .replace(/first_name/g, 'First Name')
                                        .replace(/last_name/g, 'Last Name')
                                        .replace(/middle_name/g, 'Middle Name')
                                        .replace(/date_of_birth/g, 'Date of Birth')
                                        .replace(/class_level/g, 'Class Level')
                                        .replace(/phone_number/g, 'Phone Number')
                                        .replace(/parent_name/g, 'Parent Name')
                                        .replace(/parent_email/g, 'Parent Email')
                                        .replace(/parent_phone/g, 'Parent Phone')
                                        .replace(/state_of_origin/g, 'State of Origin')
                                        .replace(/local_govt_area/g, 'LGA')
                                        .replace(/admission_number/g, 'Admission Number');
                                    
                                    return (
                                        <div
                                            key={index}
                                            className="bg-red-50 p-3 rounded-lg text-sm text-red-700 flex items-start gap-2"
                                        >
                                            <span className="text-red-500 font-bold shrink-0">Row {error.row}:</span>
                                            <span>{readableError}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}