import React, { useMemo, useRef, useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { toast } from 'react-toastify'
import axios from 'axios'
import styles from './SitaaraHousingFinance.module.css'
import quickStyles from '../../components/au small finance/Ausmallfinanceform.module.css'
import StageCalculater from '../../components/stage calculater/StageCalculater'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import logopng from '../../assets/logo.png'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export default function SitaaraHousingFinanceFinalReport() {
  const location = useLocation()
  const [formData, setFormData] = useState(() => location.state?.formData ?? {})
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false)
  const [showCalculator, setShowCalculator] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [savedReportId, setSavedReportId] = useState(null)
  const reportRef = useRef(null)

  useEffect(() => {
    console.log('=== FINAL REPORT LOADED ===');
    console.log('Location state:', location.state);
    console.log('Form data from state:', location.state?.formData);
    console.log('Number of fields received:', Object.keys(location.state?.formData || {}).length);

    if (location.state?.formData && Object.keys(location.state.formData).length > 0) {
      console.log('Setting form data in final report...');
      console.log('Sample fields from navigation:', {
        applicantsName: location.state.formData.applicantsName,
        dateOfTechnicalInitiation: location.state.formData.dateOfTechnicalInitiation,
        proposalIdApplicationNo: location.state.formData.proposalIdApplicationNo
      });
      // FIXED: Replace entire formData instead of merging
      setFormData(location.state.formData);
      console.log('Form data set successfully');
    } else {
      console.warn('âš ï¸ No form data received from navigation state');
    }
  }, [location.state])

  const pdfFileName = useMemo(() => {
    const safe = (v) =>
      String(v || '')
        .trim()
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
        .replace(/\s+/g, '_')
        .slice(0, 50)

    const date = new Date()
    const yyyy = String(date.getFullYear())
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const dd = String(date.getDate()).padStart(2, '0')

    const applicant = safe(formData.applicantsName) || safe(formData.ApplicantsNames) || 'Applicant'
    const bank      = safe(formData.bankName)        || safe(formData.BankName)        || 'Bank'

    return `TECHNICAL_VALUATION_${applicant}_${bank}_${yyyy}${mm}${dd}.pdf`
  }, [formData.applicantsName, formData.ApplicantsNames, formData.bankName, formData.BankName])

  // Save report to MongoDB
  const handleSaveReport = async () => {
    if (isSaving) return;

    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        toast.error('Please login to save the report');
        return;
      }

      const reportData = {
        ...formData,
        status: 'draft',
        assignedTo: 'office-engineer',
        workflowStage: 'office-engineer'
      };

      let response;
      // Get formId from location state or savedReportId
      const formId = location.state?.formId || savedReportId;

      if (!formId) {
        toast.error('No form ID found. Please start from the form page.');
        return;
      }

      // Update the existing form with final report data
      response = await axios.put(
        `${API_BASE_URL}/ausmall-finance-form/${formId}`,
        reportData
      );

      setSavedReportId(formId);
      toast.success('Final Report saved successfully!');

      console.log('Report saved:', response.data);
    } catch (error) {
      console.error('Error saving report:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save report';
      toast.error(`Save failed: ${errorMessage}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Helper: prepare a cloned table element for clean PDF rendering
  const prepareTableClone = (tableEl, clonedDoc) => {
    clonedDoc.querySelectorAll('button').forEach(btn => { btn.style.display = 'none' })
    tableEl.querySelectorAll('input[type="file"]').forEach(input => {
      const parent = input.parentElement
      if (parent && !parent.querySelector('img')) { parent.style.display = 'none' } else { input.style.display = 'none' }
    })
    tableEl.querySelectorAll('label').forEach(label => {
      const f = label.getAttribute('for') || ''
      if (f.includes('Upload') || f.includes('photo') || f.includes('Photo') || label.textContent.includes('Upload')) label.style.display = 'none'
    })
    const rowsToRemove = []
    tableEl.querySelectorAll('tr').forEach(row => {
      const hasFile = row.querySelector('input[type="file"]')
      const hasPhotoLabel = row.querySelector('label[for*="photo"], label[for*="Photo"]')
      if (hasFile || hasPhotoLabel) {
        let valid = false
        row.querySelectorAll('img').forEach(img => { if (img.src && img.src !== '' && img.src !== 'null' && !img.src.includes('logo')) valid = true })
        if (!valid) rowsToRemove.push(row)
      }
    })
    rowsToRemove.forEach(row => row.parentNode && row.parentNode.removeChild(row))
    tableEl.style.backgroundColor = '#ffffff'
    tableEl.style.borderCollapse = 'collapse'
    tableEl.style.width = '100%'
    tableEl.style.margin = '0'
    tableEl.style.padding = '0'
    tableEl.querySelectorAll('td, th').forEach(cell => {
      cell.style.backgroundColor = '#ffffff'; cell.style.color = '#000000'; cell.style.border = '1px solid #000000'; cell.style.padding = '8px'
    })
    tableEl.querySelectorAll('input:not([type="file"]), textarea, select').forEach(input => {
      const value = input.value || input.getAttribute('value') || ''
      const span = clonedDoc.createElement('span')
      span.textContent = value
      span.style.cssText = 'display:inline-block;width:100%;padding:4px 6px;font-family:Arial,sans-serif;font-size:13px;font-weight:500;color:#000;background:#fff;border:none;box-sizing:border-box;line-height:1.4;white-space:pre-wrap;word-break:break-word;'
      input.parentNode.replaceChild(span, input)
    })
    tableEl.querySelectorAll('label, h1, h2, h3, h4, h5, h6, p, span, div').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color || el.style.color === 'transparent') el.style.color = '#000000'
      el.style.opacity = '1'; el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('name').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color) el.style.color = 'green'
      el.style.opacity = '1'; el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('img').forEach(img => {
      img.style.display = 'block'; img.style.visibility = 'visible'; img.style.opacity = '1'
      if (img.dataset.fixed) {
        // html2canvas does not support object-fit, so lay out the "contain" fit with explicit pixel sizes
        const boxW = parseFloat(img.dataset.boxw)
        const nw = parseFloat(img.dataset.nw)
        const nh = parseFloat(img.dataset.nh)
        const boxH = 300
        if (boxW && nw && nh) {
          const scale = Math.min(boxW / nw, boxH / nh)
          const w = nw * scale
          const h = nh * scale
          img.style.width = `${w}px`
          img.style.height = `${h}px`
          img.style.maxWidth = 'none'
          img.style.objectFit = 'fill'
          img.style.margin = `${(boxH - h) / 2 + 10}px 0 0 ${(boxW - w) / 2}px`
          img.style.backgroundColor = 'transparent'
          const wrap = img.parentElement
          if (wrap) {
            wrap.style.height = `${boxH + 10}px`
            wrap.style.overflow = 'hidden'
          }
        }
        return
      }
      img.style.maxWidth = '100%'; img.style.height = 'auto'
    })
    tableEl.querySelectorAll('caption').forEach(caption => {
      caption.style.display = 'table-caption'; caption.style.captionSide = 'top'; caption.style.backgroundColor = '#ffffff'
      caption.style.padding = '0'; caption.style.margin = '0'; caption.style.border = 'none'; caption.style.width = '100%'; caption.style.textAlign = 'center'
    })
  }

  const handleDownloadPdf = async () => {
    if (!reportRef.current || isDownloadingPdf) return
    setIsDownloadingPdf(true)
    try {
      const prevScrollX = window.scrollX
      const prevScrollY = window.scrollY
      window.scrollTo(0, 0)
      await new Promise((r) => setTimeout(r, 600))
      const allTables = Array.from(reportRef.current.querySelectorAll(':scope > table'))
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true, precision: 16 })
      const margin = 8
      const contentWidthMm = pdf.internal.pageSize.getWidth() - margin * 2
      const contentHeightMm = pdf.internal.pageSize.getHeight() - margin * 2
      let pageIndex = 0
      // True when a canvas region has (almost) no visible content — only whitespace or a stray border line
      const isRegionBlank = (canvas, y, h) => {
        const { data, width } = canvas.getContext('2d').getImageData(0, y, canvas.width, h)
        let inkRows = 0
        for (let row = 0; row < h; row++) {
          const base = row * width * 4
          for (let x = 0; x < width; x += 2) {
            const i = base + x * 4
            if (data[i] < 240 || data[i + 1] < 240 || data[i + 2] < 240) { inkRows++; break }
          }
        }
        return inkRows <= 8
      }
      for (let ti = 0; ti < allTables.length; ti++) {
        const tableEl = allTables[ti]
        const hasAnyImage = tableEl.querySelector('img[src]')
        const hasOnlyFileInputs = !hasAnyImage && tableEl.querySelectorAll('input[type="file"]').length > 0 && tableEl.querySelectorAll('tr').length <= 3
        if (hasOnlyFileInputs) continue
        // Record each fixed-size photo's box width and natural size for the clone
        tableEl.querySelectorAll('img[data-fixed]').forEach(img => {
          img.dataset.boxw = img.clientWidth
          img.dataset.nw = img.naturalWidth
          img.dataset.nh = img.naturalHeight
        })
        const tableCanvas = await html2canvas(tableEl, {
          scale: 2.5, useCORS: true, allowTaint: false, backgroundColor: '#ffffff', logging: false,
          scrollX: 0, scrollY: -window.scrollY, windowWidth: tableEl.scrollWidth, windowHeight: tableEl.scrollHeight,
          width: tableEl.scrollWidth, height: tableEl.scrollHeight, imageTimeout: 15000, removeContainer: true, foreignObjectRendering: false,
          onclone: (clonedDoc, clonedEl) => { clonedEl.style.margin = '0'; clonedEl.style.padding = '0'; prepareTableClone(clonedEl, clonedDoc) },
        })
        if (!tableCanvas.width || !tableCanvas.height) continue
        if (isRegionBlank(tableCanvas, 0, tableCanvas.height)) continue
        const pxPerMm = tableCanvas.width / contentWidthMm
        const tableHeightMm = tableCanvas.height / pxPerMm
        if (tableHeightMm <= contentHeightMm * 1.08) {
          // Shrink slightly if it overflows by a small amount, to avoid a near-empty extra page
          if (pageIndex > 0) pdf.addPage()
          const fit = Math.min(1, contentHeightMm / tableHeightMm)
          const drawW = contentWidthMm * fit
          pdf.addImage(tableCanvas.toDataURL('image/jpeg', 0.92), 'JPEG', margin + (contentWidthMm - drawW) / 2, margin, drawW, tableHeightMm * fit, undefined, 'FAST')
          pageIndex++
        } else {
          const pageSlicePx = Math.floor(contentHeightMm * pxPerMm)
          const sliceCanvas = document.createElement('canvas')
          sliceCanvas.width = tableCanvas.width
          const sliceCtx = sliceCanvas.getContext('2d', { alpha: false })
          let renderedPx = 0
          while (renderedPx < tableCanvas.height) {
            const slicePx = Math.min(pageSlicePx, tableCanvas.height - renderedPx)
            // Skip a blank slice (only whitespace/border) that would create an extra blank page
            if (isRegionBlank(tableCanvas, renderedPx, slicePx)) { renderedPx += slicePx; continue }
            sliceCanvas.height = slicePx
            sliceCtx.fillStyle = '#ffffff'; sliceCtx.fillRect(0, 0, sliceCanvas.width, slicePx)
            sliceCtx.drawImage(tableCanvas, 0, renderedPx, tableCanvas.width, slicePx, 0, 0, tableCanvas.width, slicePx)
            if (pageIndex > 0) pdf.addPage()
            pdf.addImage(sliceCanvas.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, contentWidthMm, slicePx / pxPerMm, undefined, 'FAST')
            renderedPx += slicePx; pageIndex++
          }
        }
      }
      if (pageIndex === 0) { toast.error('Could not capture the report. Please try again.'); return }
      pdf.save(pdfFileName)
      toast.success(`PDF downloaded successfully! (${pageIndex} pages)`)
      window.scrollTo(prevScrollX, prevScrollY)
    } catch (err) {
      console.error('PDF export failed:', err)
      const message = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unknown error'
      toast.error(`PDF generation failed: ${message}`)
      alert(`PDF Error: ${message}\nCheck console for details`)
    } finally {
      setIsDownloadingPdf(false)
    }
  }

  const handleChange = (e) => {
    const target = e.target;
    const { name, type, value, files, checked } = target;

    if (!name) return;

    if (type === 'file') {
      const file = files?.[0] || null;
      setFormData((prev) => ({ ...prev, [name]: file }));
      return;
    }

    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      return;
    }

    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      if (name === 'TotalFairMarketValue') {
        const totalFairMarketValue = parseFloat(value) || 0;
        if (totalFairMarketValue > 0) {
          const forcedSaleValue = totalFairMarketValue * 0.8;
          updated.ForcedSaleValue = forcedSaleValue.toFixed(2);
        } else {
          updated.ForcedSaleValue = '';
        }
      }


      if (name === 'SBUA' || name === 'AdoptedRate') {
        const sbua = parseFloat(name === 'SBUA' ? value : prev.SBUA) || 0;
        const adoptedRate = parseFloat(name === 'AdoptedRate' ? value : prev.AdoptedRate) || 0;
        const totalValue = sbua * adoptedRate;
        if (sbua > 0 && adoptedRate > 0) {
          updated.TotalValue = totalValue.toFixed(2);
        } else {
          updated.TotalValue = '0';
        }
        const additionalsCost = parseFloat(prev.AdditionalsCost) || 0;
        const newTotalValue = sbua > 0 && adoptedRate > 0 ? totalValue : (parseFloat(prev.TotalValue) || 0);
        const fmv = newTotalValue + additionalsCost;
        updated.TotalFairMarketValue = (newTotalValue > 0 || additionalsCost > 0) ? fmv.toFixed(2) : '0';
        if (parseFloat(updated.TotalFairMarketValue) > 0) {
          updated.ForcedSaleValue = (parseFloat(updated.TotalFairMarketValue) * 0.8).toFixed(2);
        }
      }

      if (name === 'TotalValue' || name === 'AdditionalsCost') {
        const totalValue = parseFloat(name === 'TotalValue' ? value : prev.TotalValue) || 0;
        const additionalsCost = parseFloat(name === 'AdditionalsCost' ? value : prev.AdditionalsCost) || 0;
        const fmv = totalValue + additionalsCost;
        updated.TotalFairMarketValue = (totalValue > 0 || additionalsCost > 0) ? fmv.toFixed(2) : '0';
        if (parseFloat(updated.TotalFairMarketValue) > 0) {
          updated.ForcedSaleValue = (parseFloat(updated.TotalFairMarketValue) * 0.8).toFixed(2);
        }
      }

      if (name === 'LandPlotArea' || name === 'RecommendedRate' || name === 'SpecialAmenities') {
        const landPlotArea = parseFloat(name === 'LandPlotArea' ? value : prev.LandPlotArea) || 0;
        const recommendedRate = parseFloat(name === 'RecommendedRate' ? value : prev.RecommendedRate) || 0;
        const specialAmenities = parseFloat(name === 'SpecialAmenities' ? value : prev.SpecialAmenities) || 0;
        const totalLandValue = (landPlotArea * recommendedRate) + specialAmenities;
        updated.TotalLandValue = (landPlotArea > 0 || recommendedRate > 0 || specialAmenities > 0)
          ? totalLandValue.toFixed(2)
          : '0';
      }

      if (name === 'AdoptableBuiltUpArea' || name === 'ConstructionCost') {
        const adoptableBuiltUpArea = parseFloat(name === 'AdoptableBuiltUpArea' ? value : prev.AdoptableBuiltUpArea) || 0;
        const constructionCost = parseFloat(name === 'ConstructionCost' ? value : prev.ConstructionCost) || 0;
        const totalConstructionValue = adoptableBuiltUpArea * constructionCost;
        updated.Totalvalue = (adoptableBuiltUpArea > 0 || constructionCost > 0)
          ? totalConstructionValue.toFixed(2)
          : '0';
      }

      if (name === 'TotalLandValue' || name === 'Totalvalue' || name === 'AdditionalCosts') {
        const totalLandValue = parseFloat(name === 'TotalLandValue' ? value : prev.TotalLandValue) || 0;
        const totalConstructionValue = parseFloat(name === 'Totalvalue' ? value : prev.Totalvalue) || 0;
        const additionalCosts = parseFloat(name === 'AdditionalCosts' ? value : prev.AdditionalCosts) || 0;
        const totalFairMarketValues = totalLandValue + totalConstructionValue + additionalCosts;
        updated.TotalFairMarketValues = (totalLandValue > 0 || totalConstructionValue > 0 || additionalCosts > 0)
          ? totalFairMarketValues.toFixed(2)
          : '0';
        if (parseFloat(updated.TotalFairMarketValues) > 0) {
          updated.ForcedSaleValue = (parseFloat(updated.TotalFairMarketValues) * 0.8).toFixed(2);
        }
      }
      // Auto-calculate INDIVIDUAL PROPERTY DETAILS columns
      const indivAreaFields = [
        'landAreaOpted', 'landMarketRate', 'landDocArea', 'landActualArea', 'landPermissibleArea', 'landCarpetArea',
        'buaGFAreaOpted', 'buaGFMarketRate', 'buaGFDocArea', 'buaGFActualArea', 'buaGFPermissibleArea', 'buaGFCarpetArea',
        'buaFFAreaOpted', 'buaFFMarketRate', 'buaFFDocArea', 'buaFFActualArea', 'buaFFPermissibleArea', 'buaFFCarpetArea',
        'bua2ndAreaOpted', 'bua2ndMarketRate', 'bua2ndDocArea', 'bua2ndActualArea', 'bua2ndPermissibleArea', 'bua2ndCarpetArea',
        'bua3rdAreaOpted', 'bua3rdMarketRate', 'bua3rdDocArea', 'bua3rdActualArea', 'bua3rdPermissibleArea', 'bua3rdCarpetArea',
      ];
      if (indivAreaFields.includes(name)) {
        const v = (field) => parseFloat(name === field ? value : prev[field]) || 0;

        // --- LAND row ---
        updated.landTotalValue = (v('landAreaOpted') && v('landMarketRate'))
          ? (v('landAreaOpted') * v('landMarketRate')).toFixed(2) : '';

        // --- BUA GF row ---
        const gfA = v('buaGFAreaOpted'), gfB = v('buaGFMarketRate');
        updated.buaGFTotalValue = (gfA && gfB) ? (gfA * gfB).toFixed(2) : '';

        // --- BUA FF row ---
        const ffA = v('buaFFAreaOpted'), ffB = v('buaFFMarketRate');
        updated.buaFFTotalValue = (ffA && ffB) ? (ffA * ffB).toFixed(2) : '';

        // --- BUA 2nd row ---
        const s2A = v('bua2ndAreaOpted'), s2B = v('bua2ndMarketRate');
        updated.bua2ndTotalValue = (s2A && s2B) ? (s2A * s2B).toFixed(2) : '';

        // --- BUA 3rd row ---
        const s3A = v('bua3rdAreaOpted'), s3B = v('bua3rdMarketRate');
        updated.bua3rdTotalValue = (s3A && s3B) ? (s3A * s3B).toFixed(2) : '';

        // --- TOTAL AREA row = GF + FF + 2nd + 3rd (LAND excluded) ---
        const sumArea   = gfA + ffA + s2A + s3A;
        updated.totalAreaOpted = sumArea > 0 ? sumArea.toFixed(2) : '';

        const sumTV = (gfA * gfB) + (ffA * ffB) + (s2A * s2B) + (s3A * s3B);
        updated.totalAreaTotalValue = sumTV > 0 ? sumTV.toFixed(2) : '';

        // --- TOTAL/REALIZABLE VALUE (AT PRESENT) = LAND Total Value + BUA Total Value (A*B) ---
        const landTV = v('landAreaOpted') * v('landMarketRate');
        const realizableValue = landTV + sumTV;
        updated.TotalFairMarketValues = realizableValue > 0 ? realizableValue.toFixed(2) : '';

        // --- TOTAL FUTURE VALUE (AFTER COMPLETION) = same as TOTAL/REALIZABLE VALUE ---
        updated.totalFutureValue = realizableValue > 0 ? realizableValue.toFixed(2) : '';

        // --- DISTRESS VALUE = 80% of TOTAL FUTURE VALUE (AFTER COMPLETION) ---
        updated.TotalForcedDistressedValue = realizableValue > 0
          ? (realizableValue * 0.8).toFixed(2) : '';

        // --- DOCUMENT AREA total = GF + FF + 2nd + 3rd ---
        const sumDoc = v('buaGFDocArea') + v('buaFFDocArea') + v('bua2ndDocArea') + v('bua3rdDocArea');
        updated.totalDocArea = sumDoc > 0 ? sumDoc.toFixed(2) : '';

        // --- ACTUAL SITE AREA total = GF + FF + 2nd + 3rd ---
        const sumActual = v('buaGFActualArea') + v('buaFFActualArea') + v('bua2ndActualArea') + v('bua3rdActualArea');
        updated.totalActualArea = sumActual > 0 ? sumActual.toFixed(2) : '';

        // --- PERMISSIBLE AREA total = GF + FF + 2nd + 3rd ---
        const sumPerm = v('buaGFPermissibleArea') + v('buaFFPermissibleArea') + v('bua2ndPermissibleArea') + v('bua3rdPermissibleArea');
        updated.totalPermissibleArea = sumPerm > 0 ? sumPerm.toFixed(2) : '';

        // --- CARPET AREA total = GF + FF + 2nd + 3rd ---
        const sumCarpet = v('buaGFCarpetArea') + v('buaFFCarpetArea') + v('bua2ndCarpetArea') + v('bua3rdCarpetArea');
        updated.totalCarpetArea = sumCarpet > 0 ? sumCarpet.toFixed(2) : '';
      }

      return updated;
    });
  };

  const handleFileChange = (e) => {
    const { name } = e.target;
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, [name]: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeletePhoto = (photoName) => {
    setFormData((prev) => ({ ...prev, [photoName]: null }));
  };


  // Extract values from formData
  const nameOfvaluationAgency = formData.nameOfvaluationAgency || '';
  const dateOfTechnicalInitiation = formData.dateOfTechnicalInitiation || '';
  const sellerName = formData.sellerName || '';
  const habitationPercentage = formData.habitationPercentage || '';
  const applicantsName = formData.applicantsName || '';
  const developmentInScheme = formData.developmentInScheme || '';
  const dateOfSiteVisit = formData.dateOfSiteVisit || '';
  const requestFrom = formData.requestFrom || '';
  const dateOfReportRelease = formData.dateOfReportRelease || '';
  const proposalIdApplicationNo = formData.proposalIdApplicationNo || '';
  const transactionType = formData.transactionType || '';
  const requestedFrom = formData.requestedFrom || '';
  const flatPlotNumber = formData.flatPlotNumber || '';
  const localReferrerName = formData.localReferrerName || '';
  const localReferrerNo = formData.localReferrerNo || '';
  const technicalValuerRate = formData.technicalValuerRate || '';
  const localReferrerRate = formData.localReferrerRate || '';
  const reviewerDecision = formData.reviewerDecision || '';
  const currentOwnerSellerName = formData.currentOwnerSellerName || '';
  const personMetAtSiteName = formData.personMetAtSiteName || '';
  const contactNoForPersonMet = formData.contactNoForPersonMet || '';
  const addressAsPerTRF = formData.addressAsPerTRF || '';
  const addressLine2 = formData.addressLine2 || '';
  const addressAsPerLegalDocuments = formData.addressAsPerLegalDocuments || '';
  const addressAsPerActualSite = formData.addressAsPerActualSite || '';
  const documentsProvided = formData.documentsProvided || '';
  const statusHolding = formData.statusHolding || '';
  const widthOfApproachRoad = formData.widthOfApproachRoad || '';
  const deliveryAgency = formData.deliveryAgency || '';
  const typeOfProperty = formData.typeOfProperty || '';
  const floorPropertyUsage = formData.floorPropertyUsage || '';
  const natureOfConstruction = formData.natureOfConstruction || '';
  const constructionTypeRow = formData.constructionTypeRow || '';
  const stateName = formData.stateName || '';
  const purchaseFrom = formData.purchaseFrom || '';
  const propertyLimit = formData.propertyLimit || '';
  const villageField = formData.villageField || '';
  const executiveSignature = formData.executiveSignature || '';
  const vendorDigitalSignature = formData.vendorDigitalSignature || '';
  const mainLocality = formData.mainLocality || '';
  const districtField = formData.districtField || '';
  const subLocality = formData.subLocality || '';
  const Streetonwhichpropertyislocated = formData.Streetonwhichpropertyislocated || '';
  const NearestLandmark = formData.NearestLandmark || '';
  const Pincode = formData.Pincode || '';
  const OccupationStatus = formData.OccupationStatus || '';
  const PropertyUsage = formData.PropertyUsage || '';
  const PropertyIdentifiable = formData.PropertyIdentifiable || '';
  const PropertyDemarcatedSeparatly = formData.PropertyDemarcatedSeparatly || '';
  const PropertyIdentifiedThrough = formData.PropertyIdentifiedThrough || '';
  const CityTownVillage = formData.CityTownVillage || '';
  const RoofConstruction = formData.RoofConstruction || '';
  const TypeOfStructure = formData.TypeOfStructure || '';
  const NoOfFloors = formData.NoOfFloors || '';
  const LocatedOnFloor = formData.LocatedOnFloor || '';
  const ExternalFinishing = formData.ExternalFinishing || '';
  const TypesOfFlooring = formData.TypesOfFlooring || '';
  const PresentAge = formData.PresentAge || '';
  const FuturePhysicalLife = formData.FuturePhysicalLife || '';
  const Latitude = formData.Latitude || '';
  const Longitude = formData.Longitude || '';
  const distNearestSewaBranch = formData.distNearestSewaBranch || '';
  const cityTier = formData.cityTier || '';
  const InfrastructureInArea = formData.InfrastructureInArea || '';
  const ClassOfLocality = formData.ClassOfLocality || '';
  const TypeOfRoad = formData.TypeOfRoad || '';
  const WidthOfRoad = formData.WidthOfRoad || '';
  const Propertyareaiscommunitydominatedare = formData.Propertyareaiscommunitydominatedare || '';

  const DistanceFromBusStop = formData.DistanceFromBusStop || '';
  const DistanceFromMainMarket = formData.DistanceFromMainMarket || '';
  const DistanceFromRailwayStation = formData.DistanceFromRailwayStation || '';
  const PropertyFallsUnderSeismicZone = formData.PropertyFallsUnderSeismicZone || '';
  const PropertyFallsUnderFloodZone = formData.PropertyFallsUnderFloodZone || '';
  const PropertyfallsunderfloodZone = formData.PropertyfallsunderfloodZone || '';
  const PropertyFallsUnderCycloneZone = formData.PropertyFallsUnderCycloneZone || '';
  const PropertyFallsInCRZone = formData.PropertyFallsInCRZone || '';
  const DegreeOfRiskAssociated = formData.DegreeOfRiskAssociated || '';
  const AnyRiskOfDemolition = formData.AnyRiskOfDemolition || '';
  const BoundariesMatching = formData.BoundariesMatching || '';
  const ReasonForNonMatching = formData.ReasonForNonMatching || '';
  const LegalAreaEast = formData.LegalAreaEast || '';
  const LegalAreaWest = formData.LegalAreaWest || '';
  const LegalAreaNorth = formData.LegalAreaNorth || '';
  const LegalAreaSouth = formData.LegalAreaSouth || '';
  const LegalTotalArea = formData.LegalTotalArea || '';
  const ActualAreaEast = formData.ActualAreaEast || '';
  const ActualAreaWest = formData.ActualAreaWest || '';
  const ActualAreaNorth = formData.ActualAreaNorth || '';
  const ActualAreaSouth = formData.ActualAreaSouth || '';
  const ActualTotalArea = formData.ActualTotalArea || '';
  const Floor = formData.Floor || '';
  // INDIVIDUAL PROPERTY DETAILS - AREA OPTED (A), MARKET RATE (B), TOTAL VALUE (A*B)
  const landAreaOpted = formData.landAreaOpted || '';
  const landMarketRate = formData.landMarketRate || '';
  const landTotalValue = formData.landTotalValue || '';
  const landDocArea = formData.landDocArea || '';
  const landActualArea = formData.landActualArea || '';
  const landPermissibleArea = formData.landPermissibleArea || '';
  const landCarpetArea = formData.landCarpetArea || '';
  const buaGFAreaOpted = formData.buaGFAreaOpted || '';
  const buaGFMarketRate = formData.buaGFMarketRate || '';
  const buaGFTotalValue = formData.buaGFTotalValue || '';
  const buaGFDocArea = formData.buaGFDocArea || '';
  const buaGFActualArea = formData.buaGFActualArea || '';
  const buaGFPermissibleArea = formData.buaGFPermissibleArea || '';
  const buaGFCarpetArea = formData.buaGFCarpetArea || '';
  const buaFFAreaOpted = formData.buaFFAreaOpted || '';
  const buaFFMarketRate = formData.buaFFMarketRate || '';
  const buaFFTotalValue = formData.buaFFTotalValue || '';
  const buaFFDocArea = formData.buaFFDocArea || '';
  const buaFFActualArea = formData.buaFFActualArea || '';
  const buaFFPermissibleArea = formData.buaFFPermissibleArea || '';
  const buaFFCarpetArea = formData.buaFFCarpetArea || '';
  const bua2ndAreaOpted = formData.bua2ndAreaOpted || '';
  const bua2ndMarketRate = formData.bua2ndMarketRate || '';
  const bua2ndTotalValue = formData.bua2ndTotalValue || '';
  const bua2ndDocArea = formData.bua2ndDocArea || '';
  const bua2ndActualArea = formData.bua2ndActualArea || '';
  const bua2ndPermissibleArea = formData.bua2ndPermissibleArea || '';
  const bua2ndCarpetArea = formData.bua2ndCarpetArea || '';
  const bua3rdAreaOpted = formData.bua3rdAreaOpted || '';
  const bua3rdMarketRate = formData.bua3rdMarketRate || '';
  const bua3rdTotalValue = formData.bua3rdTotalValue || '';
  const bua3rdDocArea = formData.bua3rdDocArea || '';
  const bua3rdActualArea = formData.bua3rdActualArea || '';
  const bua3rdPermissibleArea = formData.bua3rdPermissibleArea || '';
  const bua3rdCarpetArea = formData.bua3rdCarpetArea || '';
  const totalAreaOpted = formData.totalAreaOpted || '';
  const totalAreaTotalValue = formData.totalAreaTotalValue || '';
  const totalDocArea = formData.totalDocArea || '';
  const totalActualArea = formData.totalActualArea || '';
  const totalPermissibleArea = formData.totalPermissibleArea || '';
  const totalCarpetArea = formData.totalCarpetArea || '';

  const Accommodation = formData.Accommodation || '';
  const CarpetAreaSanctioned = formData.CarpetAreaSanctioned || '';
  const CarpetAreaSite = formData.CarpetAreaSite || '';
  const PermissibleArea = formData.PermissibleArea || '';
  const AdoptedArea = formData.AdoptedArea || '';
  const LayoutplanDetails = formData.LayoutplanDetails || '';
  const BuildingSanctionApprovedPlanDetails = formData.BuildingSanctionApprovedPlanDetails || '';
  const CommencementCertificate = formData.CommencementCertificate || '';
  const CompletionCertificate = formData.CompletionCertificate || '';
  const OtherDocuments = formData.OtherDocuments || '';
  const OwnershipDocuments = formData.OwnershipDocuments || '';
  const PropertyOwner = formData.PropertyOwner || '';
  const IfPlansNotAvailable = formData.IfPlansNotAvailable || '';
  const LandPlotArea = formData.LandPlotArea || '';
  const AdoptableBuiltUpArea = formData.AdoptableBuiltUpArea || '';
  const ConstructionCost = formData.ConstructionCost || '';
  const RecommendedRate = formData.RecommendedRate || '';
  const Totalvalue = formData.Totalvalue || '';
  const TotalConstructionValue = formData.TotalConstructionValue || '';
  const SpecialAmenities = formData.SpecialAmenities || '';
  const SpecialsAmenities = formData.SpecialsAmenities || '';
  const AdditionalCosts = formData.AdditionalCosts || '';
  const AdditionalsCost = formData.AdditionalsCost || '';
  const TotalLandValue = formData.TotalLandValue || '';
  const TotalFairMarketValue = formData.TotalFairMarketValue || '';
  const TotalFairMarketValues = formData.TotalFairMarketValues || '';
  const TotalFairMarketValuePresent = formData.TotalFairMarketValuePresent || '';
  const TotalRealizableValue = formData.TotalRealizableValue || '';
  const TotalForcedDistressedValue = formData.TotalForcedDistressedValue || '';
  const TotalForcedDistressedValuePresent = formData.TotalForcedDistressedValuePresent || '';
  const TotalForcedDistressedValuePresents = formData.TotalForcedDistressedValuePresents || '';
  const TotalForcedDistressedValuecomplete = formData.TotalForcedDistressedValuecomplete || '';


  const nearestHospitalKm = formData.nearestHospitalKm || '';
  const nearestAirportKm = formData.nearestAirportKm || '';

  const SBUA = formData.SBUA || '';
  const completeInsurableValue = formData.completeInsurableValue || '';
  const proposedEstimateValue = formData.proposedEstimateValue || '';
  const totalFutureValue = formData.totalFutureValue || '';
  const AdoptedRate = formData.AdoptedRate || '';
  const TotalValue = formData.TotalValue || '';

  const TotalForcedDistressedValuecompletes = formData.TotalForcedDistressedValuecompletes || '';
  const TotalRealizableValuePresents = formData.TotalRealizableValuePresents || '';
  const TotalRealizableValuePresent = formData.TotalRealizableValuePresent || '';

  const PercentageCompletion = formData.PercentageCompletion || '';
  const constructionProgress = formData.constructionProgress || '';
  const RecommendedConstructionValue = formData.RecommendedConstructionValue || '';
  const GovernmentGuidelineLand = formData.GovernmentGuidelineLand || '';
  const LandValue = formData.LandValue || '';
  const GovernmentGuidelineFlat = formData.GovernmentGuidelineFlat || '';
  const FlatValue = formData.FlatValue || '';
  const ForcedSaleValue = formData.ForcedSaleValue || '';
  const AverageRental = formData.AverageRental || '';
  const RealizableValue = formData.RealizableValue || '';
  const flatsOnEachFloor = formData.flatsOnEachFloor || '';
  const liftsInEachWing = formData.liftsInEachWing || '';
  const TypeOfStructure2 = formData.TypeOfStructure2 || '';
  const executiveSignatureVisitor = formData.executiveSignatureVisitor || '';
  const propertyClassification = formData.propertyClassification || '';
  const proximityEncroachmentPrivate = formData.proximityEncroachmentPrivate || '';
  const proximityEncroachmentPublic = formData.proximityEncroachmentPublic || '';
  const proximityMismatchLand = formData.proximityMismatchLand || '';
  const proximityStateHighway = formData.proximityStateHighway || '';
  const proximityRiver = formData.proximityRiver || '';
  const proximityRailwayLine = formData.proximityRailwayLine || '';
  const proximityHighTensionWire = formData.proximityHighTensionWire || '';
  const proximityPondLake = formData.proximityPondLake || '';
  const propertyAuthorizedArea = formData.propertyAuthorizedArea || '';
  const propertyVillagePanchayat = formData.propertyVillagePanchayat || '';
  const publicRoadAvailable = formData.publicRoadAvailable || '';
  const utilitiesAvailable = formData.utilitiesAvailable || '';
  const propertyNegativeArea = formData.propertyNegativeArea || '';
  const waterMarkDamage = formData.waterMarkDamage || '';
  const restrictedAccess = formData.restrictedAccess || '';
  const marketabilityOfProperty = formData.marketabilityOfProperty || '';
  const constructionQualityGF = formData.constructionQualityGF || '';
  const constructionQualityFF = formData.constructionQualityFF || '';
  const constructionQualityDetail = formData.constructionQualityDetail || '';
  const presentAge2 = formData.presentAge2 || '';
  const futurePhysicalLife2 = formData.futurePhysicalLife2 || '';
  const presentAge3 = formData.presentAge3 || '';
  const futurePhysicalLife3 = formData.futurePhysicalLife3 || '';
  const climateRisk1 = formData.climateRisk1 || '';
  const majorDisasterEvent = formData.majorDisasterEvent || '';
  const remark1 = formData.remark1 || '';
  const remark2 = formData.remark2 || '';
  const remark3 = formData.remark3 || '';
  const remark4 = formData.remark4 || '';
  const remark5 = formData.remark5 || '';

  return (
    <div className={styles.container}>
      {/* Quick Access Navbar */}
      <nav className={quickStyles.quickAccessNav}>
        <h3 className={quickStyles.navTitle}>Quick Access Tools</h3>
        <div className={quickStyles.quickAccessButtons}>
          <a href="https://mail.google.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.gmail}`} title="Open Gmail">
            <span className={quickStyles.btnIcon}>✉</span>
            <span>Gmail</span>
          </a>
          <a href="https://web.whatsapp.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.whatsapp}`} title="Open WhatsApp">
            <span className={quickStyles.btnIcon}>💬</span>
            <span>WhatsApp</span>
          </a>
          <a href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.maps}`} title="Open Google Maps">
            <span className={quickStyles.btnIcon}>📍</span>
            <span>Maps</span>
          </a>
          <a href="https://chat.openai.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.chatgpt}`} title="Open ChatGPT">
            <span className={quickStyles.btnIcon}>🤖</span>
            <span>ChatGPT</span>
          </a>
          <a href="https://eASR.igrmaharashtra.gov.in/" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.esar}`} title="Maharashtra eSAR Rates">
            <span className={quickStyles.btnIcon}>₹</span>
            <span>eSAR Rates</span>
          </a>
          <a href="https://maharera.maharashtra.gov.in" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.maharera}`} title="MahaRERA Search Project">
            <span className={quickStyles.btnIcon}>🏗</span>
            <span>MahaRERA</span>
          </a>
          <button type="button" onClick={() => setShowCalculator(!showCalculator)} className={`${quickStyles.quickAccessBtn} ${quickStyles.calculator}`} title="Stage Calculator">
            <span className={quickStyles.btnIcon}>🧮</span>
            <span>Stage Calculator</span>
          </button>
        </div>
      </nav>

      {/* Stage Calculator Modal */}
      {showCalculator && (
        <div className={quickStyles.calculatorModal}>
          <div className={quickStyles.calculatorModalContent}>
            <button className={quickStyles.closeCalculator} onClick={() => setShowCalculator(false)} type="button">
              ✕
            </button>
            <StageCalculater />
          </div>
        </div>
      )}

      {/* Debug Info */}
      {Object.keys(formData).length === 0 && (
        <div style={{
          backgroundColor: '#fff3cd',
          border: '2px solid #ffc107',
          padding: '20px',
          margin: '20px 0',
          borderRadius: '8px',
          color: '#856404'
        }}>
          <name style={{ margin: '0 0 10px 0', color: '#856404' }}>⚠️ No Form Data Received</name>
          <p style={{ margin: '5px 0', color: '#856404' }}>
            The form was submitted without any data. Please go back and fill out the form before submitting.
          </p>
          <p style={{ margin: '5px 0', fontSize: '14px', color: '#856404' }}>
            Debug: formData has {Object.keys(formData).length} fields
          </p>
        </div>
      )}

      <div className={styles.downloadSection}>
        <button
          onClick={handleSaveReport}
          disabled={isSaving}
          className={styles.saveBtn}
          style={{
            marginRight: '10px',
            backgroundColor: '#28a745',
            color: 'white',
            padding: '12px 24px',
            border: 'none',
            borderRadius: '6px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: isSaving ? 'not-allowed' : 'pointer',
            opacity: isSaving ? 0.6 : 1
          }}
        >
          {isSaving ? 'Saving...' : savedReportId ? 'Update Report' : 'Save Final Report Draft'}
        </button>
        <button
          onClick={handleDownloadPdf}
          disabled={isDownloadingPdf}
          className={styles.downloadBtn}
        >
          {isDownloadingPdf ? 'Generating PDF...' : 'Download PDF'}
        </button>
      </div>
      <div
        ref={reportRef}
        data-pdf-root="sitaarahousingfinance"
        style={{
          position: 'relative',
          ...(formData.firmBackgroundLogo && {
            backgroundImage: `url(${formData.firmBackgroundLogo})`,
            backgroundPosition: 'center center',
            backgroundRepeat: 'no-repeat',
            backgroundSize: '50%',
            backgroundAttachment: 'fixed'
          })
        }}
      >
        {formData.firmBackgroundLogo && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            zIndex: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
            backgroundImage: `url(${formData.firmBackgroundLogo})`,
            backgroundPosition: 'center center',
            backgroundRepeat: 'no-repeat',
            backgroundSize: '50%',
            opacity: 0.15,
            filter: 'blur(3px)'
          }} />
        )}
        <table className={styles.reportTable}>
            <caption style={{ backgroundColor: 'white', padding: '0', border: '1px' }}>
            <div style={{ border: '2px solid black', padding: '8px', backgroundColor: 'white' }}>
              <div style={{ border: '4px solid #1a1a2e', borderRadius: '0px', overflow: 'hidden', backgroundColor: 'white', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
                <div style={{ background: 'linear-gradient(90deg, #1a1a2e 0%, #16213e 40%, #e94560 100%)', height: '8px', width: '100%' }} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 28px', background: 'linear-gradient(135deg, #ffffff 0%, #f0f4ff 100%)', gap: '20px' }}>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '52px', fontWeight: '900', color: '#1a1a2e', letterSpacing: '4px', fontFamily: 'Georgia, serif', textTransform: 'uppercase', lineHeight: 1.1 }}>SHRIKRISHNA</div>
                    <div style={{ fontSize: '32px', fontWeight: '400', color: '#e94560', letterSpacing: '6px', fontFamily: 'Georgia, serif', textTransform: 'uppercase', marginTop: '4px' }}>CONSULTANCY</div>
                    <div style={{ width: '80%', height: '2px', background: 'linear-gradient(90deg, transparent, #e94560, transparent)', margin: '10px auto' }} />
                    <div style={{ fontSize: '17px', color: '#444', lineHeight: 1.7, fontFamily: 'Arial, sans-serif' }}>
                      <div style={{ fontWeight: '600', color: '#1a1a2e', fontSize: '17px' }}>ENGG. PANKAJ SUDAM BAGUL B.E. CIVIL</div>
                      <div>REG.NO. NSK/CCT/34AB/PSB/337/42/CT-|/2020-2021</div>
                      <div>Email: SHRIKRISHNACONSULTANCY210@GMAIL.COM</div>
                      <div>MB.NO. 9730566537 / 7276113770</div>
                    </div>
                  </div>
                </div>
                <div style={{ background: 'linear-gradient(90deg, #e94560 0%, #16213e 60%, #1a1a2e 100%)', height: '5px', width: '100%' }} />
              </div>
            </div>
          </caption>
          <tr>
            <th colSpan={18} ><label> Valuation report</label></th>
          </tr>
          <tr>
            <th><label>1</label></th>
            <th colSpan={4} ><label for='proposalIdApplicationNo'>APPLICATION NUMBER :</label></th>
            <th colSpan="13"><input type='text' name='proposalIdApplicationNo' id='proposalIdApplicationNo' value={proposalIdApplicationNo} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th><label>2</label></th>
            <th colSpan={4}><label for='dateOfSiteVisit'>Date of Site Visit :</label></th>
            <th colSpan="13"><input type='text' name='dateOfSiteVisit' id='dateOfSiteVisit' value={dateOfSiteVisit} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th><label>3</label></th>
            <th colSpan={4}><label for='dateOfReportRelease'>Date of Report  :</label></th>
            <th colSpan="13"><input type='text' name='dateOfReportRelease' id='dateOfReportRelease' value={dateOfReportRelease} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th><label>4</label></th>
            <th colSpan={4}><label for='transactionType'>PRODUCT :</label></th>
            <th colSpan="13"><input type='text' name='transactionType' id='transactionType' value={transactionType} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th><label>5</label></th>
            <th colSpan={4}><label for='currentOwnerSellerName'>NAME OF PROPERTY OWNER AS PER DOCUMENT:</label></th>
            <th colSpan="13"><input type='text' name='currentOwnerSellerName' id='currentOwnerSellerName' value={currentOwnerSellerName} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th><label>6</label></th>
            <th colSpan={4}><label htmlFor="purchaseFrom">PURCHASE FROM  :</label></th>
            <th colSpan="4"><input list="PurchaseFromList" name='purchaseFrom' id='purchaseFrom' value={purchaseFrom} onChange={handleChange} />
              <datalist id="PurchaseFromList">
                <option value="INDIVIDUAL SELLER(SINGLE/JOINT) "></option>
                <option value="DEVELOPMENT AUTHORITY"></option>
                <option value="BUILDER"></option>
                <option value="JOINT"></option>
              </datalist><br></br></th>

            <th colSpan={4}><label htmlFor="propertyLimit">PROPERTY LIMITN:</label></th>
            <th colSpan="5"><input list="PropertyLimitList" name='propertyLimit' id='propertyLimit' value={propertyLimit} onChange={handleChange} />
              <datalist id="PropertyLimitList">
                <option value="GRAM PANCHAYAT"></option>
                <option value="MUNICIPLE CORPORATION"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th colSpan={5}><label htmlFor='sellerName'>NAME OF THE SELLER :</label></th>
            <th colSpan="13"><input type='text' name='sellerName' id='sellerName' value={sellerName} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th><label>7</label></th>
            <th colSpan={4}><label for='documentsProvided'>TITLE TYPE :</label></th>
            <th colSpan="13"><input type='text' name='documentsProvided' id='documentsProvided' value={documentsProvided} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th rowSpan={7}><label>8</label></th>
            <th rowSpan={7} colSpan={3}><name>PROPERTY ADDRESS (DOCUMENT)</name></th>
            <th colSpan={4}><label htmlFor='flatPlotNumber'>FLAT / PLOT / KHASRA NUMBER*:</label></th>
            <th colSpan="10"><input type='text' name='flatPlotNumber' id='flatPlotNumber' value={flatPlotNumber} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4} style={{borderLeft:'none'}}><label for='addressAsPerTRF'>ADDRESS LINE 1*</label></th>
            <th colSpan="10"><input type='text' name='addressAsPerTRF' id='addressAsPerTRF' value={addressAsPerTRF} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4} style={{borderLeft:'none'}}><label htmlFor='addressLine2'>ADDRESS LINE 2*</label></th>
            <th colSpan="10"><input type='text' name='addressLine2' id='addressLine2' value={addressLine2} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4} style={{borderLeft:'none'}}><label for='subLocality'>TALUKA / TEHSIL / MUNICIPALITY* :</label></th>
            <th colSpan="10"><input list="Sub-Locality" name='subLocality' id='subLocality' value={subLocality} onChange={handleChange} />
              <datalist id="Sub-Locality">
                <option value="Nashik"></option>
                <option value="Niphad"></option>
                <option value="Sinner"></option>
                <option value="Yeola"></option>
                <option value="Dindori"></option>
                <option value="Igatpuri"></option>
                <option value="Chandwad"></option>
                <option value="Tribakeshwar"></option>
              </datalist><br></br></th>
          </tr>

          <tr>
            <th colSpan={4} style={{borderLeft:'none'}}><label for="mainLocality">CITY*:</label></th>
            <th colSpan="10"><input list="Locality" name='mainLocality' id='mainLocality' value={mainLocality} onChange={handleChange} />
              <datalist id="Locality">
                <option value="Nashik"></option>
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={4} style={{borderLeft:'none'}}><label htmlFor="villageField">VILLAGE*</label></th>
            <th colSpan="10"><input list="VillageFieldList" name='villageField' id='villageField' value={villageField} onChange={handleChange} />
              <datalist id="VillageFieldList">
                <option value="GRAM PANCHAYAT"></option>
                <option value="MUNICIPLE CORPORATION"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th colSpan={4} style={{borderLeft:'none'}}><label htmlFor="districtField">DISTRICT*:</label></th>
            <th colSpan="10"><input list="DistrictList" name='districtField' id='districtField' value={districtField} onChange={handleChange} />
              <datalist id="DistrictList">
                <option value="Nashik"></option>
              </datalist></th>
          </tr>

          <tr>
            <th><label>9</label></th>
            <th colSpan={4} ><label for='addressAsPerActualSite'>PROPERTY ADDRESS (ACTUAL) :</label></th>
            <th colSpan="13"><input type='text' name='addressAsPerActualSite' id='addressAsPerActualSite' value={addressAsPerActualSite} onChange={handleChange}></input></th>
          </tr></table>
          
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th><label>10</label></th>
            <th colSpan="3"><label>CORDINATES (TECHNICAL VISITOR)</label></th>
            <th colSpan={3}><label for='name'>Latitude :</label></th>
            <th colSpan="4"><input type='text' name='Latitude' id='Latitude' value={Latitude} onChange={handleChange}></input></th>

            <th colSpan={3}><label for='name'>Longitude :</label></th>
            <th colSpan="4"><input type='text' name='Longitude' id='Longitude' value={Longitude} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th><label>11</label></th>
            <th colSpan={4}><label htmlFor='distNearestSewaBranch'>DIST. NEAREST SEWA BRANCH (KM) :</label></th>
            <th colSpan="5"><input type='text' name='distNearestSewaBranch' id='distNearestSewaBranch' value={distNearestSewaBranch} onChange={handleChange}></input><br></br></th>
            <th colSpan={3}><label htmlFor='cityTier'>CITY TIER (1,2,3) :</label></th>
            <th colSpan="5"><input type='text' name='cityTier' id='cityTier' value={cityTier} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th><label>12</label></th>
            <th colSpan={4}><label for='OccupationStatus'>Occupation Status :</label></th>
            <th colSpan="13"><input list="Occupation Status" name='OccupationStatus' id='OccupationStatus' value={OccupationStatus} onChange={handleChange} />
              <datalist id='Occupation Status'>
                <option value='Self'></option>
                <option value='Ranted'></option>
                <option value='Vacant'></option>
                <option value='Under-Construction'></option>
              </datalist></th>
          </tr>
          <tr>
            <th><label>13</label></th>
            <th colSpan="5"><label>NAME OF PERSON MET AT THE TIME OF INSPECTION & RELATION WITH THE BORROWER/PROPERTY OWNER</label></th>
            <th colSpan={3}><label for='personMetAtSiteName'>NAME AND CONTACT NO.:</label></th>
            <th colSpan="3"><input type='text' name='personMetAtSiteName' id='personMetAtSiteName' value={personMetAtSiteName} onChange={handleChange}></input><br></br></th>
            <th colSpan={3}><label for='contactNoForPersonMet'>RELATION :</label></th>
            <th colSpan="3"><input type='text' name='contactNoForPersonMet' id='contactNoForPersonMet' value={contactNoForPersonMet} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th><label>14</label></th>
            <th colSpan={8}> <label for="nameOfvaluationAgency">IDENTIFIER DOCUMENT(IDENTIFIER NO. I.E., ELECTRICITY METER NO.) :</label></th>
            <th colSpan="9"><input list="Name of valuation Agency" name='nameOfvaluationAgency' id='nameOfvaluationAgency' value={nameOfvaluationAgency} onChange={handleChange} />
              <datalist id="Name of valuation Agency">
                <option value="Available"> Available</option>
                <option value="Not Available"> Not Available</option>
              </datalist> </th>
          </tr>

          <tr>
            <th><label>15</label></th>
            <th colSpan={8}><label for='NearestLandmark'>POPULAR LAND MARKS :</label></th>
            <th colSpan="9"><input type='text' name='NearestLandmark' id='NearestLandmark' value={NearestLandmark} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th rowSpan={5}><label>16</label></th>
            <th rowSpan={5} colSpan={3}><label>HABITATION & VICINITY (SURROUNDING AREA )</label></th>
            <th colSpan={4}><label htmlFor='habitationPercentage'>HABITATION IN PERCENTAGE :</label></th>
            <th colSpan="10"><input type='text' name='habitationPercentage' id='habitationPercentage' value={habitationPercentage} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4} style={{borderLeft:'none'}}><label for='name'>A. NEAREST RAILWAY STATION WITH KM:</label></th>
            <th colSpan="10"> <input type='text' name='DistanceFromRailwayStation' id='DistanceFromRailwayStation' value={DistanceFromRailwayStation} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan={4} style={{borderLeft:'none'}}><label htmlFor='DistanceFromBusStop'>B. NEAREST BUS STOP WITH KM:</label></th>
            <th colSpan="10"><input type='text' name='DistanceFromBusStop' id='DistanceFromBusStop' value={DistanceFromBusStop} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan={4} style={{borderLeft:'none'}}><label htmlFor='nearestHospitalKm'>C. NEAREST HOSPITAL WITH KM</label></th>
            <th colSpan="10"><input type='text' name='nearestHospitalKm' id='nearestHospitalKm' value={nearestHospitalKm} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4} style={{borderLeft:'none'}}><label htmlFor='nearestAirportKm'>D. NEAREST AIRPORT WITH KM</label></th>
            <th colSpan="10"><input type='text' name='nearestAirportKm' id='nearestAirportKm' value={nearestAirportKm} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><label>17</label></th>
            <th colSpan={17}><label> DIMENSION DETAILS</label></th> </tr>
          <tr> <th colSpan={2}><label>Direction :</label></th>
            <th colSpan={4}><label>East</label></th>
            <th colSpan={4}><label>West</label></th>
            <th colSpan={4}><label>North</label></th>
            <th colSpan={4}><label>South</label></th></tr>

          <tr>
            <th colSpan={2}><label>DOCUMENT (FEET/MTR):</label></th>
            <td colSpan={4}><input type="text" name='LegalAreaEast' id='LegalAreaEast' value={LegalAreaEast} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='LegalAreaWest' id='LegalAreaWest' value={LegalAreaWest} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='LegalAreaNorth' id='LegalAreaNorth' value={LegalAreaNorth} placeholder='' className={styles.input} onChange={handleChange} /></td>

            <td colSpan={4}><input type="text" name='LegalAreaSouth' id='LegalAreaSouth' value={LegalAreaSouth} placeholder='' className={styles.input} onChange={handleChange} /></td>
          </tr>

          <tr> <th colSpan={2}><label>ACTUAL (FEET/MTR):</label></th>
            <td colSpan={4}><input type="text" name='ActualAreaEast' id='ActualAreaEast' value={ActualAreaEast} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='ActualAreaWest' id='ActualAreaWest' value={ActualAreaWest} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='ActualAreaNorth' id='ActualAreaNorth' value={ActualAreaNorth} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='ActualAreaSouth' id='ActualAreaSouth' value={ActualAreaSouth} placeholder='' className={styles.input} onChange={handleChange} /></td>
          </tr>
          <tr>
            <th ><label>18</label></th>
            <th colSpan={17}><label> BOUNDARY-DETAILS </label></th>
          </tr>
          <tr className={styles.colwidth} ><th colSpan={2}><label>Direction</label></th>
            <th colSpan={4}><label>East</label></th>
            <th colSpan={4} ><label>West</label></th>
            <th colSpan={4} ><label>North</label></th>
            <th colSpan='4' ><label>South</label></th></tr>

          <tr> <th colSpan={2}><label> DOCUMENT: </label></th>
            <td colSpan={4} ><input for='East' type="text" placeholder='' id='East' className={styles.input} /></td>
            <td colSpan={4} > <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td></tr>

          <tr><th colSpan={2}><label>Actual:</label></th>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td></tr></table>

             <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr>
            <th ><label>19</label></th>
            <th colSpan={4}><label htmlFor="PropertyUsage">Property Usage :</label></th>
            <th colSpan="5">
              <input list="PropertyUsageList" name='PropertyUsage' id='PropertyUsage' value={PropertyUsage} onChange={handleChange} />
              <datalist id="PropertyUsageList">
                <option value="Residential">Residential</option>
                <option value="Plot">Plot</option>
                <option value="Commercial">Commercial</option>
                <option value="MIXED USE">MIXED USE</option>
              </datalist>
            </th>
            <th colSpan={4}><label for="Type of Structure">Type of Structure :</label></th>
            <th colSpan="4"><input list="Type of Structure" name='TypeOfStructure' id='TypeOfStructure' value={TypeOfStructure} onChange={handleChange} />
              <datalist id="Type of Structure">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value="RCC AND LOAD BEARING">
                </option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='flatsOnEachFloor'>FLATS (ON EACH FLOOR ) :</label></th>
            <th colSpan="3"><input type='text' name='flatsOnEachFloor' id='flatsOnEachFloor' value={flatsOnEachFloor} onChange={handleChange}></input></th>
            <th colSpan={3}><label htmlFor='liftsInEachWing'>LIFTS (IN EACH WINGS):</label></th>
            <th colSpan="3"><input type='text' name='liftsInEachWing' id='liftsInEachWing' value={liftsInEachWing} onChange={handleChange}></input></th>

            <th colSpan={3}><label htmlFor="TypeOfStructure2">CONSTRUCTION  TYPE :</label></th>
            <th colSpan="3"><input list="ConstructionTypeList" name='TypeOfStructure2' id='TypeOfStructure2' value={TypeOfStructure2} onChange={handleChange} />
              <datalist id="ConstructionTypeList">
                <option value="PAKKA"></option>
                <option value="KACCHA TO PAKKA"></option>
                <option value="KACCHA">
                </option>
              </datalist><br></br></th>
          </tr>
          
          <tr>
            <th colSpan={3}><label htmlFor='PercentageCompletion'>STAGE OF CONSTRUCTION :</label></th>
            <th colSpan="3"> <input type='text' name='PercentageCompletion' id='PercentageCompletion' value={PercentageCompletion} onChange={handleChange}></input></th>

            <th colSpan={3}><label htmlFor='constructionProgress'>PROGRESS:</label></th>
            <th colSpan="3"> <input type='text' name='constructionProgress' id='constructionProgress' value={constructionProgress} onChange={handleChange}></input></th>

            <th colSpan={3}><label for='name'>COMPLETED:</label></th>
            <th colSpan="3"><input type='text' name='RecommendedConstructionValue' id='RecommendedConstructionValue' value={RecommendedConstructionValue} onChange={handleChange}></input><br></br></th></tr>

          <tr>
            <th colSpan={4}><label for='requestFrom'>DOCUMENTS PROVIDED:</label></th>
            <th colSpan="14"><input type='text' name='requestFrom' id='requestFrom' value={requestFrom} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><label>20</label></th>
            <th colSpan={17}><label>CURRENT FAIR MARKET VALUE & AREA DETAILS OF PROPERTY</label></th>
          </tr>
          <tr>
            <th ><label>21</label></th>
            <th colSpan={17} ><label> INDIVIDUAL PROPERTY DETAILS (IN SQ. FT. ONLY)</label></th>
          </tr>
          <tr>
            <th colSpan={3} ><label>PARTICULARS</label></th>
            <th colSpan={2} ><label>DOCUMENT AREA</label></th>
            <th colSpan={2} ><label>ACTUAL SITE AREA</label></th>
            <th colSpan={3} ><label>PERMISSIBLE AREA</label></th>
            <th colSpan={2} ><label>CARPET AREA</label></th>
            <th colSpan={2} ><label>AREA OPTED (A)</label></th>
            <th colSpan={2} ><label>MARKET RATE (B)</label></th>
            <th colSpan={2}><label>TOTAL VALUE (A*B)</label></th>
          </tr>
          <tr>
            <th colSpan={3}><label>LAND (SQ. FT.)</label></th>
            <td colSpan='2'><input type="text" name='landDocArea' id='landDocArea' value={landDocArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='landActualArea' id='landActualArea' value={landActualArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='landPermissibleArea' id='landPermissibleArea' value={landPermissibleArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='landCarpetArea' id='landCarpetArea' value={landCarpetArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='landAreaOpted' id='landAreaOpted' value={landAreaOpted} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='landMarketRate' id='landMarketRate' value={landMarketRate} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" readOnly value={landTotalValue} className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="NoOfFloors">No.of Floors in the Building :</label></th>
            <th colSpan="14">
              <input list='NoOfFloors' name='NoOfFloors' id='NoOfFloors' value={NoOfFloors} onChange={handleChange} />
              <datalist id="NoOfFloors">
                <option value="Ground + one">Ground + one</option>
                <option value="Ground + two">Ground + two</option>
                <option value="Ground + Three">Ground + Three</option>

              </datalist></th>
          </tr>
          <tr>
            <th colSpan={3} ><label>BUA ((SQ FT) GF  Floor)</label></th>
            <td colSpan='2'><input type="text" name='buaGFDocArea' id='buaGFDocArea' value={buaGFDocArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='buaGFActualArea' id='buaGFActualArea' value={buaGFActualArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='buaGFPermissibleArea' id='buaGFPermissibleArea' value={buaGFPermissibleArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='buaGFCarpetArea' id='buaGFCarpetArea' value={buaGFCarpetArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='buaGFAreaOpted' id='buaGFAreaOpted' value={buaGFAreaOpted} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='buaGFMarketRate' id='buaGFMarketRate' value={buaGFMarketRate} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" readOnly value={buaGFTotalValue} className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><label>BUA (SQ FT)FF FLOOR </label></th>
            <td colSpan='2'><input type="text" name='buaFFDocArea' id='buaFFDocArea' value={buaFFDocArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='buaFFActualArea' id='buaFFActualArea' value={buaFFActualArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='buaFFPermissibleArea' id='buaFFPermissibleArea' value={buaFFPermissibleArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='buaFFCarpetArea' id='buaFFCarpetArea' value={buaFFCarpetArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='buaFFAreaOpted' id='buaFFAreaOpted' value={buaFFAreaOpted} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='buaFFMarketRate' id='buaFFMarketRate' value={buaFFMarketRate} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" readOnly value={buaFFTotalValue} className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3} ><label>BUA (SQ FT) 2 ND FLOOR</label></th>
            <td colSpan='2'><input type="text" name='bua2ndDocArea' id='bua2ndDocArea' value={bua2ndDocArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='bua2ndActualArea' id='bua2ndActualArea' value={bua2ndActualArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='bua2ndPermissibleArea' id='bua2ndPermissibleArea' value={bua2ndPermissibleArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='bua2ndCarpetArea' id='bua2ndCarpetArea' value={bua2ndCarpetArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='bua2ndAreaOpted' id='bua2ndAreaOpted' value={bua2ndAreaOpted} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='bua2ndMarketRate' id='bua2ndMarketRate' value={bua2ndMarketRate} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" readOnly value={bua2ndTotalValue} className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3} ><label>BUA (SQ FT) 3RD FLOOR</label></th>
            <td colSpan='2'><input type="text" name='bua3rdDocArea' id='bua3rdDocArea' value={bua3rdDocArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='bua3rdActualArea' id='bua3rdActualArea' value={bua3rdActualArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='bua3rdPermissibleArea' id='bua3rdPermissibleArea' value={bua3rdPermissibleArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='bua3rdCarpetArea' id='bua3rdCarpetArea' value={bua3rdCarpetArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='bua3rdAreaOpted' id='bua3rdAreaOpted' value={bua3rdAreaOpted} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" name='bua3rdMarketRate' id='bua3rdMarketRate' value={bua3rdMarketRate} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='2'><input type="text" readOnly value={bua3rdTotalValue} className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3} ><label>TOTAL AREA</label></th>
            <td colSpan='2'><input type="text" readOnly value={totalDocArea} className={styles.input} /></td>
            <td colSpan='2'><input type="text" readOnly value={totalActualArea} className={styles.input} /></td>
            <td colSpan='3'><input type="text" readOnly value={totalPermissibleArea} className={styles.input} /></td>
            <td colSpan='2'><input type="text" readOnly value={totalCarpetArea} className={styles.input} /></td>
            <td colSpan='2'><input type="text" readOnly value={totalAreaOpted} className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" readOnly value={totalAreaTotalValue} className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={8}><label htmlFor='TotalFairMarketValues'>TOTAL/REALIZABLE VALUE (AT PRESENT)  :</label></th>
            <th colSpan="10"><input type='text' readOnly name='TotalFairMarketValues' id='TotalFairMarketValues' value={TotalFairMarketValues}></input></th>
          </tr>
          <tr>
            <th colSpan={8}><label htmlFor='TotalForcedDistressedValue'>DISTRESS VALUE:</label></th>
            <th colSpan="10"><input type='text' readOnly name='TotalForcedDistressedValue' id='TotalForcedDistressedValue' value={TotalForcedDistressedValue}></input></th>
          </tr>
          <tr>
            <td colSpan={8}><label htmlFor='completeInsurableValue'>COMPLETE INSURABLE VALUE:</label></td>
           <td colSpan='10'><input type="text" readOnly value={totalAreaTotalValue} className={styles.input} /></td>
          </tr>
          <tr>
            <td colSpan={8}><label htmlFor='proposedEstimateValue'>PROPOSED ESTIMATE VALUE :</label></td>
            <td colSpan="10"><input type='text' name='proposedEstimateValue' id='proposedEstimateValue' value={proposedEstimateValue} onChange={handleChange}></input></td>
          </tr>
          <tr>
            <td colSpan={8}><label htmlFor='totalFutureValue'>TOTAL FUTURE VALUE (AFTER COMPLETION)</label></td>
            <td colSpan="10"><input type='text' readOnly name='totalFutureValue' id='totalFutureValue' value={totalFutureValue}></input></td>
          </tr>
          <tr>
            <th ><label>22</label></th>
            <th colSpan={17}><label>APARTMENT DETAILS</label></th>
          </tr>
          <tr>
            <th colSpan={3}><label>PARTICULARS</label></th>
            <th colSpan={3}><label>CARPET AREA</label></th>
            <th colSpan={3}><label>BUILT- UP AREA</label></th>
            <th colSpan={3}><label>SUPER BUILT-UP AREA (A)</label></th>
            <th colSpan={3}><label>MARKET RATE (B)</label></th>
            <th colSpan={3} ><label>TOTAL VALUE (A*B)</label></th>
          </tr>
          <tr>
            <th colSpan={3} ><label>SPECIFY FLOOR(1ST ,2ND,â€¦)</label></th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><label>INSURABLE VALUE</label></th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <th colSpan={3}><label htmlFor='apartmentTotalValue'>TOTAL VALUE :</label></th>
            <th colSpan="3"><input type='text' name='apartmentTotalValue' id='apartmentTotalValue' value={formData.apartmentTotalValue || ''} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th ><label>23</label></th>
            <th colSpan={10}><label htmlFor="marketabilityOfProperty">MARKETABILITY OF PROPERTY (GOOD/AVERAGE) :</label></th>
            <th colSpan="7">
              <input list="MarketabilityList" name='marketabilityOfProperty' id='marketabilityOfProperty' value={marketabilityOfProperty} onChange={handleChange} />
              <datalist id="MarketabilityList">
                <option value="Average">Average</option>
                <option value="Good">Good</option>
              </datalist>
            </th>
          </tr>
          </table>
           <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th ><label>24</label></th>
            <th colSpan={10}><label htmlFor='propertyAuthorizedArea'>WHETHER PROPERTY SITUATED IN AUTHORIZED/APPROVED AREA OF LOCAL AUTHORITY (YES/NO) :</label></th>
            <th colSpan="7">
              <input list="YesNoList24" name='propertyAuthorizedArea' id='propertyAuthorizedArea' value={propertyAuthorizedArea} onChange={handleChange} />
              <datalist id="YesNoList24">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
          </tr>

          <tr>
            <th ><label>25</label></th>
            <th colSpan={10}><label htmlFor='propertyVillagePanchayat'>WHETHER PROPERTY IS SITUATED AT VILLAGE / PANCHAYAT / MUNICIPAL CORPORATION AREA (YES/NO) :</label></th>
            <th colSpan="7">
              <input list="YesNoList25" name='propertyVillagePanchayat' id='propertyVillagePanchayat' value={propertyVillagePanchayat} onChange={handleChange} />
              <datalist id="YesNoList25">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
          </tr>
          
          <tr>
            <th ><label>26</label></th>
            <th colSpan={10}><label htmlFor='publicRoadAvailable'>WHETHER PUBLIC ROAD TO APPROACH PROPERTY AVAILABLE (YES/NO):</label></th>
            <th colSpan="7">
              <input list="YesNoList26" name='publicRoadAvailable' id='publicRoadAvailable' value={publicRoadAvailable} onChange={handleChange} />
              <datalist id="YesNoList26">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
          </tr>
          <tr>
            <th ><label>27</label></th>
            <th colSpan={10}><label htmlFor='utilitiesAvailable'>WHETHER ELECTRICITY, DRINKING WATER & DRAINAGE SYSTEM AVAILABLE IN THE VICINITY (YES/NO):</label></th>
            <th colSpan="7">
              <input list="YesNoList27" name='utilitiesAvailable' id='utilitiesAvailable' value={utilitiesAvailable} onChange={handleChange} />
              <datalist id="YesNoList27">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
          </tr>
          <tr>
            <th ><label>28</label></th>
            <th colSpan={10}><label htmlFor='propertyNegativeArea'>WHETHER PROPERTY SITUATED IN NEGATIVE AREA (YES/NO):</label></th>
            <th colSpan="7">
              <input list="YesNoList28" name='propertyNegativeArea' id='propertyNegativeArea' value={propertyNegativeArea} onChange={handleChange} />
              <datalist id="YesNoList28">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>



          </tr>
          <tr>
            <th ><label>29</label></th>
            <th colSpan={10}><label htmlFor='waterMarkDamage'>WATER MARK DAMAGE (MAJOR DAMAGE FOR FULL DEED & CONTENTS ARE ILLEGIBLE)* (YES/NO):</label></th>
            <th colSpan="7">
              <input list="YesNoList29" name='waterMarkDamage' id='waterMarkDamage' value={waterMarkDamage} onChange={handleChange} />
              <datalist id="YesNoList29">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
          </tr>

          <tr>
            <th ><label>30</label></th>
            <th colSpan={4}><label htmlFor='restrictedAccess'>RESTRICTED ACCESS/ LAND LOCKED*:</label></th>
            <th colSpan="13">
              <input list="YesNoList30" name='restrictedAccess' id='restrictedAccess' value={restrictedAccess} onChange={handleChange} />
              <datalist id="YesNoList30">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
          </tr>
          <tr>
            <th ><label>32</label></th>
            <th colSpan={17}><name>ADDITIONAL PROPERTY DETAILS</name></th>
          </tr>
          <tr>
            <th colSpan={3}><label>PROPERTY CLASSIFICATION</label></th>
            <th colSpan={3}><label>WIDTH OF APPROACH ROAD IN FEET</label></th>
            <th colSpan={4}><label>PROPERTY TYPE </label></th>
            <th colSpan={4} ><label>CONSTRUCTION AREA ON LAND (%)</label></th>
            <th colSpan={4}><label>PLOT COVERAGE %</label></th>
          </tr>
          <tr>
            <th colSpan="3"><input list="PropertyClassificationList" name='propertyClassification' id='propertyClassification' value={propertyClassification} onChange={handleChange} />
              <datalist id="PropertyClassificationList">
                <option value="Free Hold"></option>
                <option value="Lease Holding"></option>
              </datalist></th>
            <th colSpan="3"><input list="WidthOfApproachRoadList" name='widthOfApproachRoad' id='widthOfApproachRoad' value={widthOfApproachRoad} onChange={handleChange} />
              <datalist id="WidthOfApproachRoadList">
                <option value="URBAN"></option>
                <option value="SEMI URBAN"></option>
                <option value="RURAL"></option>
                <option value="METRO"></option>
              </datalist></th>
         
            <th colSpan="4"><input list="TypeofProperty" name='typeOfProperty' id='typeOfProperty' value={typeOfProperty} onChange={handleChange} />
              <datalist id='TypeofProperty'>
                <option value="Flat"></option>
                <option value="Row House"></option>
                <option value="FLOOR"></option>
                <option value="Shop"></option>
                <option value="INDEPENDANT HOUSE"></option>
                <option value="Office"></option>
                <option value="FACTORY"></option>
                <option value="Plot"></option>
                <option value="VILLA"></option>
              </datalist></th>
              <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>

            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>

          </tr>
          <tr>
            <th colSpan={3}><label>PROXIMITY TO ENCROACHMENT ON PRIVATE LAND</label></th>
            <th colSpan={3} ><label>ENCROACHMENT ON PRIVATE LAND(%)</label></th>
            <th colSpan={3}><label>PROXIMITY TO ENCROACHMENT ON PUBLIC LAND</label></th>
            <th colSpan={3}><label>ENCROACHMENT ON PUBLIC LAND(%)</label></th>
            <th colSpan={3}><label>PROXIMITY TO MISMATCH IN LAND AREA</label></th>
            <th colSpan={3} ><label>MISMATCH IN LAND AREA(%)</label></th>
          </tr>
          <tr>
            <th colSpan="3">
              <input list="YesNoListEP" name='proximityEncroachmentPrivate' id='proximityEncroachmentPrivate' value={proximityEncroachmentPrivate} onChange={handleChange} />
              <datalist id="YesNoListEP">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <th colSpan="3">
              <input list="YesNoListEPub" name='proximityEncroachmentPublic' id='proximityEncroachmentPublic' value={proximityEncroachmentPublic} onChange={handleChange} />
              <datalist id="YesNoListEPub">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <th colSpan="3">
              <input list="YesNoListML" name='proximityMismatchLand' id='proximityMismatchLand' value={proximityMismatchLand} onChange={handleChange} />
              <datalist id="YesNoListML">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3} ><label>PROXIMITY TO STATE HIGHWAY / NATIONAL HIGHWAY</label></th>
            <th colSpan={3}><label>DISTANCE BETWEEN PROPERTY & STATE HIGHWAY/NATIONAL HIGHWAY (METER)</label></th>
            <th colSpan={3} ><label>PROXIMITY TO RIVER</label></th>
            <th colSpan={3}><label>DISTANCE BETWEEN PROPERTY & RIVER (METER)</label></th>
            <th colSpan={3} ><label>PROXIMITY TO RAILWAY LINE</label></th>
            <th colSpan={3} ><label>DISTANCE BETWEEN PROPERTY & RAILWAY LINE (METER)</label></th>
          </tr>
          <tr>

            <th colSpan="3">
              <input list="YesNoListSH" name='proximityStateHighway' id='proximityStateHighway' value={proximityStateHighway} onChange={handleChange} />
              <datalist id="YesNoListSH">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <th colSpan="3">
              <input list="YesNoListRV" name='proximityRiver' id='proximityRiver' value={proximityRiver} onChange={handleChange} />
              <datalist id="YesNoListRV">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>

            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>

            <th colSpan="3">
              <input list="YesNoListRL" name='proximityRailwayLine' id='proximityRailwayLine' value={proximityRailwayLine} onChange={handleChange} />
              <datalist id="YesNoListRL">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4}><label>PROXIMITY TO HIGH TENSION WIRE PASSING OVER COLLATERAL</label></th>
            <th colSpan={5}><label>HIGH TENSION WIRE PASSING OVER COLLATERAL (METER)</label></th>
            <th colSpan={4}><label>PROXIMITY TO POND / LAKE</label></th>
            <th colSpan={5} ><label>DISTANCE BETWEEN PROPERTY & POND / LAKE (METER)</label></th>
          </tr>
          <tr>
            <th colSpan="4">
              <input list="YesNoListHT" name='proximityHighTensionWire' id='proximityHighTensionWire' value={proximityHighTensionWire} onChange={handleChange} />
              <datalist id="YesNoListHT">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
            <td colSpan='5'><input type="text" placeholder='' className={styles.input} /></td>
            <th colSpan="4">
              <input list="YesNoListPL" name='proximityPondLake' id='proximityPondLake' value={proximityPondLake} onChange={handleChange} />
              <datalist id="YesNoListPL">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
            <td colSpan='5'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          </table>
           <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th colSpan={18} ><label>WE HEREBY DECLARE THAT :- </label></th>
          </tr>
          <tr>
            <th ><label>1 </label></th>
            <th colSpan={17}>
              <p>
                THE PROPERTY WAS INSPECTED BY OUR ENGINEER <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td></p>

            </th>
          </tr>

          <tr>
            <th ><label>2 </label></th>
            <th colSpan={17}>
              <p> REPORT PREPARED BY ENGINEER 'ENGG. PANKAJ BAGUL' AND APPROVED BY 'ENGG. PANKAJ BAGUL'
              </p>

            </th>
          </tr>

          <tr>
            <th ><label>3 </label></th>
            <th colSpan={17}>
              <p> THE INFORMATION FURNISHED ABOVE IS TRUE AND CORRECT TO THE BEST OF OUR KNOWLEDGE AND BELIEF AND TAKES INTO ACCOUNT INFORMATION AND / OR DOCUMENTS SUBMITTED OR SHOWN TO US BY THE CLIENT/BANK.
              </p>
            </th>
          </tr>
          
          <tr>
            <th ><label>4 </label></th>
            <th colSpan={17}>
              <p> THE FAIR MARKET VALUE INDICATED IN THE REPORT IS AN OPINION OF THE VALUE PREVAILING ON THE DATE OF THE SAID REPORT AND IS BASED ON MARKET FEEDBACK ON VALUES OF SIMILAR PROPERTIES. THE CLIENT IS FREE TO OBTAIN OTHER INDEPENDENT OPINIONS ON THE SAME.
              </p>
            </th>
          </tr>

          <tr>
            <th ><label>5 </label></th>
            <th colSpan={17}>
              <p> THE FAIR MARKET VALUE OF SUCH PROPERTIES / LOCALITIES MAY INCREASE OR DECREASE, DEPENDING ON THE FUTURE MARKET CONDITIONS AND SCENARIOS.
              </p>
            </th>
          </tr>

          <tr>
            <th ><label>6 </label></th>
            <th colSpan={17}>
              <p> THIS REPORT DOES NOT CERTIFY OR CONFIRM ANY OWNERSHIP OR TITLE OF THE PROPERTY THAT HAS BEEN VALUED.
              </p>
            </th>
          </tr>

          <tr>
            <th ><label>7 </label></th>
            <th colSpan={17}>
              <p>  I HAVE NO DIRECT OR INDIRECT INTEREST IN THE PROPERTY VALUED.
              </p>
            </th>
          </tr>
          <tr>
            <th ><label>8 </label></th>
            <th colSpan={17}>
              <p>  VALIDITY OF THIS REPORT IS 60 DAYS FROM MENTIONED DATE OF REPORT.
              </p>
            </th>
          </tr>
          <tr>
            <th colSpan={8}><label htmlFor="executiveSignatureVisitor">EXECUTIVE SIGNATURE (VISITOR NAME (EMP CODE)):</label></th>
            <th colSpan="10"><input list="ExecutiveSignatureList" name='executiveSignatureVisitor' id='executiveSignatureVisitor' value={executiveSignatureVisitor} onChange={handleChange} />
              <datalist id="ExecutiveSignatureList">
                <option value="ENGG. PANKAJ BAGUL STEY0327">ENGG. PANKAJ BAGUL STEY0327</option>

              </datalist><br></br></th>
          </tr>
          <tr>
            <th colSpan={18}><label for="Type of Structure">VENDOR DIGITAL SIGNATURE(NAME):</label></th>
          </tr>


          <tr>
            <th ><label>33</label></th>
            <th colSpan={17}><label>INDIVIDUAL PROPERTY DETAILS</label></th>
          </tr>

          <tr>
            <th colSpan="3"><label>FLOOR (PROPERTY USAGE)</label></th>
            <th colSpan="3"><label>NATURE OF CONSTRUCTION</label></th>
            <th colSpan="3"><label>PROPERTY AGE (YEARS)</label></th>
            <th colSpan="3"><label>RESIDUAL AGE (YEARS)</label></th>
            <th colSpan="3"><label>CONSTRUCTION QUALITY</label></th>
            <th colSpan="3" ><label>COMPLETION STAGE (%)</label></th>
          </tr>
          <tr>
            <th colSpan="3"><input list="FloorPropertyUsageList" name='floorPropertyUsage' id='floorPropertyUsage' value={floorPropertyUsage} onChange={handleChange} />
              <datalist id='FloorPropertyUsageList'>
                <option value="RESIDENTIAL"></option>
                <option value="COMMERCIAL"></option>
                <option value="MIXED USE"></option>
              </datalist></th>

            <th colSpan="3"><input list="NatureOfConstructionList" name='natureOfConstruction' id='natureOfConstruction' value={natureOfConstruction} onChange={handleChange} />
              <datalist id='NatureOfConstructionList'>
                <option value="RCC"></option>
                <option value="LOAD BEARING"></option>
                <option value="RCC AND LOAD BEARING"></option>
              </datalist></th>

            <th colSpan="3"><input type='text' name='PresentAge' id='PresentAge' value={PresentAge} onChange={handleChange}></input></th>
            <th colSpan="3"><input type='number' name='FuturePhysicalLife' id='FuturePhysicalLife' value={FuturePhysicalLife} onChange={handleChange}></input><br></br></th>

            <th colSpan="3">
              <input list="ConstructionQualityGFList" name='constructionQualityGF' id='constructionQualityGF' value={constructionQualityGF} onChange={handleChange} />
              <datalist id="ConstructionQualityGFList">
                <option value="Average">Average</option>
                <option value="Poor">Fair</option>
                <option value="Good">Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist></th>

            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th colSpan={3} ><label>F.F/S.F/TF</label></th>

            <th colSpan="3"><input list="ConstructionTypeRowList" name='constructionTypeRow' id='constructionTypeRow' value={constructionTypeRow} onChange={handleChange} />
              <datalist id='ConstructionTypeRowList'>
                <option value="RCC"></option>
                <option value="LOAD BEARING"></option>
                <option value="RCC AND LOAD BEARING"></option>
              </datalist></th>

            <th colSpan="3"><input type='text' name='presentAge2' id='presentAge2' value={presentAge2} onChange={handleChange}></input></th>
            <th colSpan="3"><input type='number' name='futurePhysicalLife2' id='futurePhysicalLife2' value={futurePhysicalLife2} onChange={handleChange}></input><br></br></th>

            <th colSpan="3">
              <input list="ConstructionQualityFFList" name='constructionQualityFF' id='constructionQualityFF' value={constructionQualityFF} onChange={handleChange} />
              <datalist id="ConstructionQualityFFList">
                <option value="Average">Average</option>
                <option value="Poor">Fair</option>
                <option value="Good">Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist></th>

            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th ><label>34</label></th>
            <th colSpan={17}><label>PROPERTY CONSTRUCTION DETAILS</label></th>
          </tr>
          <tr>
            <th colSpan={4}> <label for="Roof Construction">NATURE OF CONSTRUCTION : LOAD BEARING /RCC :</label></th>
            <th colSpan="5"><input list="Roof Construction" name='RoofConstruction' id='RoofConstruction' value={RoofConstruction} onChange={handleChange} />
              <datalist id="Roof Construction">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value="Under-Construction"></option>
              </datalist></th>
            <th colSpan={4}><label htmlFor='developmentInScheme'>DEVELOPMENT IN THE SCHEME (%) : 90-100 :</label></th>
            <th colSpan="5"><input type='text' name='developmentInScheme' id='developmentInScheme' value={developmentInScheme} onChange={handleChange}></input></th>
          </tr>


          <tr>
            <th colSpan={3} ><label>PROPERTY AGE (YEARS)</label></th>
            <th colSpan={3}><label>RESIDUAL AGE (YEARS)</label></th>
            <th colSpan={4} ><label>QUALITY</label></th>
            <th colSpan={4}><label>DIST. NEAREST SEWA BRANCH (KM)</label></th>
            <th colSpan={4} ><label>DIST. NEAREST SEWA BRANCH (KM)</label></th>
          </tr>
          <tr>
            <th colSpan="3"><input type='text' name='presentAge3' id='presentAge3' value={presentAge3} onChange={handleChange}></input></th>
            <th colSpan="3"><input type='number' name='futurePhysicalLife3' id='futurePhysicalLife3' value={futurePhysicalLife3} onChange={handleChange}></input><br></br></th>

            <th colSpan="4">
              <input list="ConstructionQualityDetailList" name='constructionQualityDetail' id='constructionQualityDetail' value={constructionQualityDetail} onChange={handleChange} />
              <datalist id="ConstructionQualityDetailList">
                <option value="Average">Average</option>
                <option value="Poor">Poor</option>
                <option value="Good">Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist></th>

            <th colSpan="4"><input type='text' name='branchNameId' id='branchNameId' value={formData.branchNameId ?? ''} onChange={handleChange}></input></th>

            <th colSpan="4"><input list="ConstructionStageList" name='constructionStageDetail' id='constructionStageDetail' value={formData.constructionStageDetail || ''} onChange={handleChange} />
              <datalist id='ConstructionStageList'>
                <option value="PLOT OR LAND"></option>
                <option value="UNDER CONSTRUCTION"></option>
                <option value="COMPLETED"></option>
              </datalist></th>
          </tr>

          <tr>
            <th ><label>34</label></th>
            <th colSpan={17}><name>REFERENCE RATE DETAILS</name></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='localReferrerName'>LOCAL REFERRER NAME:</label></th>
            <th colSpan="5"><input type='text' name='localReferrerName' id='localReferrerName' value={localReferrerName} onChange={handleChange}></input><br></br></th>

            <th colSpan={4}><label htmlFor='localReferrerNo'>LOCAL REFERRER NO.:</label></th>
            <th colSpan="5"><input type='text' name='localReferrerNo' id='localReferrerNo' value={localReferrerNo} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='technicalValuerRate'>TECHNICAL VALUER RATE:</label></th>
            <th colSpan="5"><input type='text' name='technicalValuerRate' id='technicalValuerRate' value={technicalValuerRate} onChange={handleChange}></input><br></br></th>

            <th colSpan={4}><label htmlFor='localReferrerRate'>LOCAL REFERRER RATE:</label></th>
            <th colSpan="5"><input type='text' name='localReferrerRate' id='localReferrerRate' value={localReferrerRate} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={3} ><label>UNIT</label></th>
            <th colSpan={3}><label>MIN RATE (INR)*</label></th>
            <th colSpan={3}><label>MAX RATE (INR)*</label></th>
            <th colSpan={3}><label>UNIT</label></th>
            <th colSpan={3} ><label>MIN RATE (INR)*</label></th>
            <th colSpan={3}><label>MAX RATE (INR)*</label></th>
          </tr>
          <tr>
            <th colSpan={3}><label>SQ. FT.</label></th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <th colSpan={3}><name>SQ. FT.</name></th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr></table>

           <table className={styles.reportTable} style={{ marginTop: '10px' }}>
            
           
          <tr><th ><label>36</label></th>
            <th colSpan="17"><name>  PROPERTY VISIT OBSERVATIONS - REMARKS:</name></th></tr>
          {[1, 2, 3, 4, 5].map(n => (
            <tr key={n}>
              <th colSpan={2}><label htmlFor={`Remark${n}`}>Remark {n} :</label></th>
              <th colSpan={16}>
                <input type="text" id={`Remark${n}`} name={`remark${n}`} list={`Remark${n}List`} value={formData[`remark${n}`] || ''} onChange={handleChange} />
                <datalist id={`Remark${n}List`}>
                  <option value="" />
                  <option value="Address - " />
                  <option value="Area " />
                  <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II,  Commencement Certificate, Approved Drawing plan" />
                  <option value="Unit number,Name plate and society board is not displayed on site. Property is identified  through Person met at the site" />
                </datalist>
                <br />
              </th>
            </tr>
          ))}
          <tr>
            <th ><label>37</label></th>
            <th colSpan="17"><label>  CLIMATE RELATED RISKS:</label></th>
          </tr>
          <tr>
            <th ><label>1</label></th>
            <th colSpan={14}><label htmlFor="climateRisk1">LOCATION IS PRONE TO WHICH CLIMATE RISK? :</label></th>
            <th colSpan="3"><input list="ClimateRiskList" name='climateRisk1' id='climateRisk1' value={climateRisk1} onChange={handleChange} />
              <datalist id="ClimateRiskList">
                <option value="Yes"></option>
                <option value="No"></option>
              </datalist></th>
          </tr>
          <tr>
            <th ><label>2</label></th>
            <th colSpan={14}><label htmlFor="majorDisasterEvent">ANY MAJOR DISASTER EVENT SUCH AS EARTHQUAKE, CYCLONE, FLOODS, ETC. IN THE AREA? :</label></th>
            <th colSpan="3"><input list="MajorDisasterList" name='majorDisasterEvent' id='majorDisasterEvent' value={majorDisasterEvent} onChange={handleChange} />
              <datalist id="MajorDisasterList">
                <option value="Yes"></option>
                <option value="No"></option>
              </datalist></th>
          </tr>

          <tr>
            <th colSpan={9}><label for="stateName">EXECUTIVE SIGNATURE (VISITOR NAME (EMP CODE)):</label></th>
            <th colSpan="9"><input list="State" name='stateName' id='stateName' value={stateName} onChange={handleChange} />
              <datalist id="StateName">
                <option value="ENGG. PANKAJ BAGUL STEY0327"></option>
              </datalist><br></br></th>
          </tr>

          <tr>
            <th ><label>38</label></th>
            <th colSpan={17} ><label>REVIEWER - REMARKS</label></th>
          </tr>
          <tr>
            <th ><label>1</label></th>
            <th colSpan={4}><label for='requestedFrom'>REVIEWER DECISION :</label></th>
            <th colSpan="13"><input type='text' name='requestedFrom' id='requestedFrom' value={requestedFrom} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><label>2</label></th>
            <td colSpan='17'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={9}><label for="stateName">VENDOR DIGITAL SIGNATURE(NAME)</label></th>
            <th colSpan="9"><input list="State" name='stateName' id='stateName' value={stateName} onChange={handleChange} />
              <datalist id="StateName">
                <option value="ENGG. PANKAJ BAGUL STEY0327"></option>
              </datalist><br></br></th>
          </tr>

          <tr>
            <th colSpan={18}><p>
              PHOTOGRAPHS(INTERNAL/EXTERNAL/ELECRICITY BILL & APPROACH ROAD PHOTOGRAPH)ONE ADDITIONAL PHOTOGRAPH TO HAVE SELFIE OF VISITING VALUER/ REPRESENTATIVE IN FRONT OF THE PROPERTY. PICTURES CAPTURED FROM GPS MAPS HAVING LAT LONG COORDINATES ARE PREFERABLE. </p>
            </th>

          </tr>
          <tr>
            <th colSpan={2}><label for='currentOwnerSellerName'>OWNER NAME :</label></th>
             <th colSpan="16"><input type='text' name='currentOwnerSellerName' id='currentOwnerSellerName' value={currentOwnerSellerName} onChange={handleChange}></input></th>
          </tr></table>

           <table className={styles.reportTable} style={{ marginTop: '10px' }}>


          <tr>
            <td colSpan="17">
              <name>{formData.Uploadphotosatelitemap_label || 'Satellite Map'}:</name>
              {formData.Uploadphotosatelitemap ? (
                <div>
                  <img
                    src={formData.Uploadphotosatelitemap}
                    alt={formData.Uploadphotosatelitemap_label || 'Satellite Map'}
                    style={{ maxWidth: '100%', height: 'auto', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('Uploadphotosatelitemap')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='Uploadphotosatelitemap'>Upload photo satelite map:</label>
                  <input type='file' name='Uploadphotosatelitemap' id='Uploadphotosatelitemap' onChange={handleFileChange} />
                </>
              )}
              <br />
            </td>

          </tr>
         </table>
         <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr>
            <th ><label>40</label></th>
            <td colSpan="17"><name>PHOTOGRAPHS OF PROPERTY:</name></td></tr>

          <tr>
            <td colSpan="9">
              <name>{formData.UploadphotoHall_label || 'Hall'}:</name>
              {formData.UploadphotoHall ? (
                <div>
                  <img
                    src={formData.UploadphotoHall}
                    alt={formData.UploadphotoHall_label || 'Hall'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoHall')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoHall'>Upload photo Hall:</label>
                  <input type='file' name='UploadphotoHall' id='UploadphotoHall' onChange={handleFileChange} />
                </>
              )}
            </td>
            <td colSpan="9">
              <name>{formData.UploadphotoKichen_label || 'Kitchen'}:</name>
              {formData.UploadphotoKichen ? (
                <div>
                  <img
                    src={formData.UploadphotoKichen}
                    alt={formData.UploadphotoKichen_label || 'Kitchen'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoKichen')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoKichen'>Upload photo Kitchen:</label>
                  <input type='file' name='UploadphotoKichen' id='UploadphotoKichen' onChange={handleFileChange} />
                </>
              )}
            </td>
          </tr>

          <tr>
            <td colSpan="9">
              <name>{formData.UploadphotoBedroom_label || 'Bedroom'}:</name>
              {formData.UploadphotoBedroom ? (
                <div>
                  <img
                    src={formData.UploadphotoBedroom}
                    alt={formData.UploadphotoBedroom_label || 'Bedroom'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoBedroom')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoBedroom'>Upload photo Bedroom:</label>
                  <input type='file' name='UploadphotoBedroom' id='UploadphotoBedroom' onChange={handleFileChange} />
                </>
              )}
            </td>
            
            <td colSpan="9">
              <name>{formData.UploadphotoOtherRoom_label || 'Other Room'}:</name>
              {formData.UploadphotoOtherRoom ? (
                <div>
                  <img
                    src={formData.UploadphotoOtherRoom}
                    alt={formData.UploadphotoOtherRoom_label || 'Other Room'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoOtherRoom')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoOtherRoom'>Upload photo other room:</label>
                  <input type='file' name='UploadphotoOtherRoom' id='UploadphotoOtherRoom' onChange={handleFileChange} />
                </>
              )}
            </td>
          </tr></table>

           <table className={styles.reportTable} style={{ marginTop: '10px' }}>

      

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoOtherPhoto_label || 'Other Photo'}:</name>
              {formData.UploadphotoOtherPhoto ? (
                <div>
                  <img
                    src={formData.UploadphotoOtherPhoto}
                    alt={formData.UploadphotoOtherPhoto_label || 'Other Photo'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoOtherPhoto')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoOtherPhoto'>Upload photo other photo:</label>
                  <input type='file' name='UploadphotoOtherPhoto' id='UploadphotoOtherPhoto' onChange={handleFileChange} />
                </>
              )}
            </th>

            <th colSpan="9">
              <name>{formData.UploadphotoExternalPhoto_label || 'External Photo'}:</name>
              {formData.UploadphotoExternalPhoto ? (
                <div>
                  <img
                    src={formData.UploadphotoExternalPhoto}
                    alt={formData.UploadphotoExternalPhoto_label || 'External Photo'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoExternalPhoto')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoExternalPhoto'>Upload photo external photo:</label>
                  <input type='file' name='UploadphotoExternalPhoto' id='UploadphotoExternalPhoto' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoFrontSite_label || 'Front Site'}:</name>
              {formData.UploadphotoFrontSite ? (
                <div>
                  <img
                    src={formData.UploadphotoFrontSite}
                    alt={formData.UploadphotoFrontSite_label || 'Front Site'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoFrontSite')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoFrontSite'>Upload photo front site:</label>
                  <input type='file' name='UploadphotoFrontSite' id='UploadphotoFrontSite' onChange={handleFileChange} />
                </>
              )}
            </th>


            <th colSpan="9">
              <name>{formData.UploadphotoRoadSite_label || 'Road Site'}:</name>
              {formData.UploadphotoRoadSite ? (
                <div>
                  <img
                    src={formData.UploadphotoRoadSite}
                    alt={formData.UploadphotoRoadSite_label || 'Road Site'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoRoadSite')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoRoadSite'>Upload photo road site:</label>
                  <input type='file' name='UploadphotoRoadSite' id='UploadphotoRoadSite' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr></table>

           <table className={styles.reportTable} style={{ marginTop: '10px' }}>

         

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'}:</name>
              {formData.UploadphotoSelfieWithProperty ? (
                <div>
                  <img
                    src={formData.UploadphotoSelfieWithProperty}
                    alt={formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoSelfieWithProperty')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoSelfieWithProperty'>Upload photo selfie with property:</label>
                  <input type='file' name='UploadphotoSelfieWithProperty' id='UploadphotoSelfieWithProperty' onChange={handleFileChange} />
                </>
              )}
            </th>
            <th colSpan="9">
              <name>{formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'}:</name>
              {formData.UploadphotoSelfieWithPerson ? (
                <div>
                  <img
                    src={formData.UploadphotoSelfieWithPerson}
                    alt={formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoSelfieWithPerson')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoSelfieWithPerson'>Upload photo selfie with person met at property:</label>
                  <input type='file' name='UploadphotoSelfieWithPerson' id='UploadphotoSelfieWithPerson' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>

        </table>
      </div>
    </div>
  )
}
