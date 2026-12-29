import React, { useMemo, useRef, useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { toast } from 'react-toastify'
import axios from 'axios'
import styles from './WesternFinance.module.css'
import quickStyles from '../../components/au small finance/Ausmallfinanceform.module.css'
import StageCalculater from '../../components/stage calculater/StageCalculater'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import logopng from '../../assets/logo.png'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export default function UnnattiFInservFinalReport() {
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
        .slice(0, 60)

    const date = new Date()
    const yyyy = String(date.getFullYear())
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const dd = String(date.getDate()).padStart(2, '0')

    const base =
      safe(formData.proposalIdApplicationNo) ||
      safe(formData.applicantsName) ||
      `report_${yyyy}${mm}${dd}`

    return `TECHNICAL_VALUATION_${base}_${yyyy}${mm}${dd}.pdf`
  }, [formData.applicantsName, formData.proposalIdApplicationNo])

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

      if (name === 'TotalFairMarketValues') {
        const totalFairMarketValues = parseFloat(value) || 0;
        if (totalFairMarketValues > 0) {
          const forcedSaleValue = totalFairMarketValues * 0.8;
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

      if (name === 'LandAreaSqFt' || name === 'RateAdoptedSqFt') {
        const landAreaSqFt = parseFloat(name === 'LandAreaSqFt' ? value : prev.LandAreaSqFt) || 0;
        const rateAdoptedSqFt = parseFloat(name === 'RateAdoptedSqFt' ? value : prev.RateAdoptedSqFt) || 0;
        updated.LandValue = (landAreaSqFt > 0 && rateAdoptedSqFt > 0)
          ? (landAreaSqFt * rateAdoptedSqFt).toFixed(2)
          : '';
      }

      // Building value auto-calculation for each floor
      const floorKeys = ['BASEMENT', 'GF', 'FF', 'SF', 'TF'];
      const builtUpAreaKeys = floorKeys.map(f => `BuiltUpArea_${f}`);
      const rateAdoptedKeys = floorKeys.map(f => `RateAdopted_${f}`);
      const buildingValueKeys = floorKeys.map(f => `BuildingValue_${f}`);

      if (builtUpAreaKeys.includes(name) || rateAdoptedKeys.includes(name)) {
        // Find which floor triggered the change
        const triggerFloor = floorKeys.find(f =>
          name === `BuiltUpArea_${f}` || name === `RateAdopted_${f}`
        );
        if (triggerFloor) {
          const area = parseFloat(name === `BuiltUpArea_${triggerFloor}` ? value : prev[`BuiltUpArea_${triggerFloor}`]) || 0;
          const rate = parseFloat(name === `RateAdopted_${triggerFloor}` ? value : prev[`RateAdopted_${triggerFloor}`]) || 0;
          updated[`BuildingValue_${triggerFloor}`] = (area > 0 && rate > 0)
            ? (area * rate).toFixed(2)
            : '';
        }
        // Recalculate total building value
        const totalCalc = floorKeys.reduce((sum, f) => {
          const bvKey = `BuildingValue_${f}`;
          const bv = parseFloat(updated[bvKey] !== undefined ? updated[bvKey] : prev[bvKey]) || 0;
          return sum + bv;
        }, 0);
        updated.BuildingValueTotal = totalCalc > 0 ? totalCalc.toFixed(2) : '';
        // Sync Totalvalue (row 4) with the building floor total
        updated.Totalvalue = updated.BuildingValueTotal;
      }

      // Also recalculate total when a building value is manually edited
      if (buildingValueKeys.includes(name)) {
        const totalCalc = floorKeys.reduce((sum, f) => {
          const bvKey = `BuildingValue_${f}`;
          const bv = parseFloat(name === bvKey ? value : (updated[bvKey] !== undefined ? updated[bvKey] : prev[bvKey])) || 0;
          return sum + bv;
        }, 0);
        updated.BuildingValueTotal = totalCalc > 0 ? totalCalc.toFixed(2) : '';
        // Sync Totalvalue (row 4) with the building floor total
        updated.Totalvalue = updated.BuildingValueTotal;
      }

      // Fair Market Value after 100% Completed (1+4) = LandValue (row1) + Totalvalue (row4)
      // This block runs AFTER floor calcs so updated.BuildingValueTotal/Totalvalue are already set above.
      // Row 6: Forced Sale Value (90%) = TotalFairMarketValue * 0.90
      // Row 7: Forced/Distress sale value (80%) = TotalFairMarketValue * 0.80
      const fmvTriggers = [
        'LandValue', 'Totalvalue',
        'LandAreaSqFt', 'RateAdoptedSqFt',
        'BuiltUpArea_BASEMENT', 'RateAdopted_BASEMENT',
        'BuiltUpArea_GF', 'RateAdopted_GF',
        'BuiltUpArea_FF', 'RateAdopted_FF',
        'BuiltUpArea_SF', 'RateAdopted_SF',
        'BuiltUpArea_TF', 'RateAdopted_TF',
      ];
      if (fmvTriggers.includes(name)) {
        const landVal = parseFloat(updated.LandValue ?? prev.LandValue) || 0;
        const totalBuildingVal = parseFloat(updated.Totalvalue ?? prev.Totalvalue) || 0;
        const fmv100 = landVal + totalBuildingVal;
        updated.TotalFairMarketValue = fmv100 > 0 ? fmv100.toFixed(2) : '';
        updated.TotalRealizableValuePresent = fmv100 > 0 ? (fmv100 * 0.9).toFixed(2) : '';
        updated.TotalForcedDistressedValuePresents = fmv100 > 0 ? (fmv100 * 0.8).toFixed(2) : '';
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
  const applicantsName = formData.applicantsName || '';
  const dateOfSiteVisit = formData.dateOfSiteVisit || '';
  const requestFrom = formData.requestFrom || '';
  const dateOfReportRelease = formData.dateOfReportRelease || '';
  const proposalIdApplicationNo = formData.proposalIdApplicationNo || '';
  const transactionType = formData.transactionType || '';
  const requestedFrom = formData.requestedFrom || '';
  const currentOwnerSellerName = formData.currentOwnerSellerName || '';
  const personMetAtSiteName = formData.personMetAtSiteName || '';
  const contactNoForPersonMet = formData.contactNoForPersonMet || '';
  const addressAsPerTRF = formData.addressAsPerTRF || '';
  const addressAsPerLegalDocuments = formData.addressAsPerLegalDocuments || '';
  const addressAsPerActualSite = formData.addressAsPerActualSite || '';
  const documentsProvided = formData.documentsProvided || '';
  const statusHolding = formData.statusHolding || '';
  const deliveryAgency = formData.deliveryAgency || '';
  const typeOfProperty = formData.typeOfProperty || '';
  const stateName = formData.stateName || '';
  const mainLocality = formData.mainLocality || '';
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


  const SBUA = formData.SBUA || '';
  const AdoptedRate = formData.AdoptedRate || '';
  const TotalValue = formData.TotalValue || '';

  const TotalForcedDistressedValuecompletes = formData.TotalForcedDistressedValuecompletes || '';
  const TotalRealizableValuePresents = formData.TotalRealizableValuePresents || '';
  const TotalRealizableValuePresent = formData.TotalRealizableValuePresent || '';

  const PercentageCompletion = formData.PercentageCompletion || '';
  const RecommendedConstructionValue = formData.RecommendedConstructionValue || '';
  const GovernmentGuidelineLand = formData.GovernmentGuidelineLand || '';
  const LandAreaSqFt = formData.LandAreaSqFt || '';
  const RateAdoptedSqFt = formData.RateAdoptedSqFt || '';
  const LandValue = formData.LandValue || '';
  // --- New unique fields for previously duplicated inputs ---
  const nearestHospitalKm = formData.nearestHospitalKm || '';
  const nearestAirportKm = formData.nearestAirportKm || '';
  const noOfWings = formData.noOfWings || '';
  const noOfFlatsPerFloor = formData.noOfFlatsPerFloor || '';
  const noOfLiftsInBuilding = formData.noOfLiftsInBuilding || '';
  const stageOfConstructionUnnatti = formData.stageOfConstructionUnnatti || '';
  const regNo = formData.regNo || '';
  const readyReckonerRate = formData.readyReckonerRate || '';
  const inquiriesMadeFrom = formData.inquiriesMadeFrom || '';
  const landAreaBuaApprovedPlan = formData.landAreaBuaApprovedPlan || '';
  const landAreaBuaDocument = formData.landAreaBuaDocument || '';
  const landAreaBuaSiteMeasurement = formData.landAreaBuaSiteMeasurement || '';
  const areaConsideredForValuation = formData.areaConsideredForValuation || '';
  const totalValueBuildingCompleted = formData.totalValueBuildingCompleted || '';
  const areaAsPerApprovedPlan = formData.areaAsPerApprovedPlan || '';
  const areaAsPerSiteMeasurement = formData.areaAsPerSiteMeasurement || '';
  const areaAsPerDocument = formData.areaAsPerDocument || '';
  const superBuiltUpArea = formData.superBuiltUpArea || '';
  const deviationFromSanctionPlan = formData.deviationFromSanctionPlan || '';
  const fairMarketValueAfterCompletion = formData.fairMarketValueAfterCompletion || '';
  const constructionStageUnnatti = formData.constructionStageUnnatti || '';
  const forcedSaleValue90AfterCompletion = formData.forcedSaleValue90AfterCompletion || '';
  const replacementValueInsurance = formData.replacementValueInsurance || '';
  const observationIfAny = formData.observationIfAny || '';
  const constructionEstimateByCustomer = formData.constructionEstimateByCustomer || '';
  const justifiedValueOfBuilding = formData.justifiedValueOfBuilding || '';
  const estimatedRentalIncome = formData.estimatedRentalIncome || '';
  const unnattiPlace = formData.unnattiPlace || '';
  const unnattiDate = formData.unnattiDate || '';
  const listOfPhotographs = formData.listOfPhotographs || '';
  const unnattiApplicantsName = formData.unnattiApplicantsName || '';
  const unnattiAddressAsPerActualSite = formData.unnattiAddressAsPerActualSite || '';
  // Floor-wise Building value fields
  const BuiltUpArea_BASEMENT = formData.BuiltUpArea_BASEMENT || '';
  const RateAdopted_BASEMENT = formData.RateAdopted_BASEMENT || '';
  const StageOfConstruction_BASEMENT = formData.StageOfConstruction_BASEMENT || '';
  const BuildingValue_BASEMENT = formData.BuildingValue_BASEMENT || '';
  const BuiltUpArea_GF = formData.BuiltUpArea_GF || '';
  const RateAdopted_GF = formData.RateAdopted_GF || '';
  const StageOfConstruction_GF = formData.StageOfConstruction_GF || '';
  const BuildingValue_GF = formData.BuildingValue_GF || '';
  const BuiltUpArea_FF = formData.BuiltUpArea_FF || '';
  const RateAdopted_FF = formData.RateAdopted_FF || '';
  const StageOfConstruction_FF = formData.StageOfConstruction_FF || '';
  const BuildingValue_FF = formData.BuildingValue_FF || '';
  const BuiltUpArea_SF = formData.BuiltUpArea_SF || '';
  const RateAdopted_SF = formData.RateAdopted_SF || '';
  const StageOfConstruction_SF = formData.StageOfConstruction_SF || '';
  const BuildingValue_SF = formData.BuildingValue_SF || '';
  const BuiltUpArea_TF = formData.BuiltUpArea_TF || '';
  const RateAdopted_TF = formData.RateAdopted_TF || '';
  const StageOfConstruction_TF = formData.StageOfConstruction_TF || '';
  const BuildingValue_TF = formData.BuildingValue_TF || '';
  const BuildingValueTotal = formData.BuildingValueTotal || '';
  const GovernmentGuidelineFlat = formData.GovernmentGuidelineFlat || '';
  const FlatValue = formData.FlatValue || '';
  const ForcedSaleValue = formData.ForcedSaleValue || '';
  const AverageRental = formData.AverageRental || '';
  const RealizableValue = formData.RealizableValue || '';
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
          <h2 style={{ margin: '0 0 10px 0', color: '#856404' }}>⚠️ No Form Data Received</h2>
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
        data-pdf-root="unnattiFInserv"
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
       
        <table className={styles.reportTable} style={{ marginBottom: '170px' }}>
          <caption style={{
            backgroundColor: 'white',
            padding: '0',
            border: '1px'
          }}>
            {/* Double Border Frame - Outer */}
            <div style={{
              border: '2px solid black',
              padding: '8px',
              backgroundColor: 'white'
            }}>
              {/* Double Border Frame - Inner */}
              <div style={{
                border: '4px solid #1a1a2e',
                borderRadius: '0px',
                overflow: 'hidden',
                backgroundColor: 'white',
                boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
              }}>
                {/* Top accent bar */}
                <div style={{
                  background: 'linear-gradient(90deg, #1a1a2e 0%, #16213e 40%, #e94560 100%)',
                  height: '8px',
                  width: '100%'
                }} />

                {/* Main header body */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '18px 28px',
                  background: 'linear-gradient(135deg, #ffffff 0%, #f0f4ff 100%)',
                  gap: '20px'
                }}>
                 

                  {/* Center: Company name */}
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{
                      fontSize: '52px',
                      fontWeight: '900',
                      color: '#1a1a2e',
                      letterSpacing: '4px',
                      fontFamily: 'Georgia, serif',
                      textTransform: 'uppercase',
                      lineHeight: 1.1
                    }}>SHRIKRISHNA</div>
                    <div style={{
                      fontSize: '32px',
                      fontWeight: '400',
                      color: '#e94560',
                      letterSpacing: '6px',
                      fontFamily: 'Georgia, serif',
                      textTransform: 'uppercase',
                      marginTop: '4px'
                    }}>CONSULTANCY</div>
                    {/* Divider */}
                    <div style={{
                      width: '80%',
                      height: '2px',
                      background: 'linear-gradient(90deg, transparent, #e94560, transparent)',
                      margin: '10px auto'
                    }} />
                    <div style={{ fontSize: '15px', color: '#444', lineHeight: 1.7, fontFamily: 'Arial, sans-serif' }}>
                      <div style={{ fontWeight: '600', color: '#1a1a2e', fontSize: '16px' }}>ENGG. PANKAJ SUDAM BAGUL B.E. CIVIL</div>
                      <div>REG.NO. NSK/CCT/34AB/PSB/337/42/CT-|/2020-2021</div>
                      <div>Email: SHRIKRISHNACONSULTANCY210@GMAIL.COM</div>
                      <div>MB.NO. 9730566537 / 7276113770</div>
                    </div>
                  </div>
                </div>


                {/* Bottom accent bar */}
                <div style={{
                  background: 'linear-gradient(90deg, #e94560 0%, #16213e 60%, #1a1a2e 100%)',
                  height: '5px',
                  width: '100%'
                }} />
              </div>
            </div>
          </caption>
          <tr>
            <th colSpan={18} ><lable> VALUATION REPORT</lable></th>
          </tr>
          <tr>
            <th colSpan={3}><label for='proposalIdApplicationNo'>Application. No. : </label></th>
            <th colSpan="3"><input type='text' name='proposalIdApplicationNo' id='proposalIdApplicationNo' value={proposalIdApplicationNo} onChange={handleChange}></input></th>

            <th colSpan={3}><label for='dateOfSiteVisit'>Date of inspection :</label></th>
            <th colSpan="3"><input type='text' name='dateOfSiteVisit' id='dateOfSiteVisit' value={dateOfSiteVisit} onChange={handleChange}></input></th>

            <th colSpan={3}><label for='dateOfReportRelease'>Date of Report :</label></th>
            <th colSpan="3"><input type='text' name='dateOfReportRelease' id='dateOfReportRelease' value={dateOfReportRelease} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th  ><lable> A) </lable></th>
            <th colSpan={17} ><lable> General details</lable></th>
          </tr>
          <tr>
            <th ><lable>1</lable></th>
            <th colSpan={4}><label for='transactionType'>Transaction type :</label></th>

            <th colSpan="13"><input type='text' name='transactionType' id='transactionType' value={transactionType} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>2</lable></th>
            <th colSpan={4}><label for='applicantsName'>Name of current applicant :</label></th>
            <th colSpan="13"><input type='text' name='applicantsName' id='applicantsName' value={applicantsName} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><lable>3</lable></th>
            <th colSpan={4}><label for='currentOwnerSellerName'>Name of Current Owner/Seller :</label></th>
            <th colSpan="13"><input type='text' name='currentOwnerSellerName' id='currentOwnerSellerName' value={currentOwnerSellerName} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><lable>4</lable></th>
            <th colSpan={4}> <label for='addressAsPerLegalDocuments'>Property address (as per docs)  :</label></th>
            <th colSpan="13"> <input type='text' name='addressAsPerLegalDocuments' id='addressAsPerLegalDocuments' value={addressAsPerLegalDocuments} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>5</lable></th>
            <th colSpan={4}><label for='addressAsPerActualSite'>Property address (on inspection) with Pin code :</label></th>
            <th colSpan="13"><input type='text' name='addressAsPerActualSite' id='addressAsPerActualSite' value={addressAsPerActualSite} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th ><lable>6</lable></th>
            <th colSpan={4}><label for='NearestLandmark'>Nearest Landmark :</label></th>
            <th colSpan="13"><input type='text' name='NearestLandmark' id='NearestLandmark' value={NearestLandmark} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><lable>7</lable></th>
            <th colSpan={4}><label for='name'>Latitude :</label></th>
            <th colSpan="4"><input type='text' name='Latitude' id='Latitude' value={Latitude} onChange={handleChange}></input></th>

            <th colSpan={4}><label for='name'>Longitude :</label></th>
            <th colSpan="5"><input type='text' name='Longitude' id='Longitude' value={Longitude} onChange={handleChange}></input><br></br></th>

          </tr>
          <tr>
            <th ><lable>8</lable></th>
            <th colSpan={4}><label for='personMetAtSiteName'>Name of the person met at a site :</label></th>
            <th colSpan="4"><input type='text' name='personMetAtSiteName' id='personMetAtSiteName' value={personMetAtSiteName} onChange={handleChange}></input><br></br></th>

            <th colSpan={4}><label for='contactNoForPersonMet'>Contact No for person met :</label></th>
            <th colSpan="5"><input type='number' name='contactNoForPersonMet' id='contactNoForPersonMet' value={contactNoForPersonMet} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th ><lable>9</lable></th>
            <th colSpan={4}><label for='OccupationStatus'>Property currently occupied by (owner/self/tenant/vacant) :</label></th>
            <th colSpan="13"><input list="Occupation Status" name='OccupationStatus' id='OccupationStatus' value={OccupationStatus} onChange={handleChange} />
              <datalist id='Occupation Status'>
                <option value='self'></option>
                <option value='tenant'></option>
                <option value='vacant'></option>
                <option value='owner'></option>
              </datalist></th>
          </tr>

          <tr>
            <th ><lable>10</lable></th>
            <th colSpan={4}><label for='requestFrom'>If occupied, then since when:</label></th>
            <th colSpan="13"><input type='text' name='requestFrom' id='requestFrom' value={requestFrom} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><lable>B</lable></th>
            <th colSpan={17}><lable>Surrounding locality details</lable></th></tr>

          <tr>
            <th ><lable>1</lable></th>
            <th colSpan={4}><label for='Pincode'>With in the Limitation of :</label></th>
            <th colSpan="13"><input type='text' name='Pincode' id='Pincode' value={Pincode} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th rowSpan={3} ><lable>2</lable></th>
            <th colSpan={17} ><lable>Habitation & Vicinity ( Surrounding Area )</lable></th>
          </tr>
          <tr>
            <th ><lable>A</lable></th>
            <th colSpan={4}><label for='lable'>Distance from Railway Station(KM) :</label></th>
            <th colSpan="12"><input type='text' name='DistanceFromRailwayStation' id='DistanceFromRailwayStation' value={DistanceFromRailwayStation} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>B</lable></th>
            <th colSpan={4}><label htmlFor='DistanceFromBusStop'>Distance from Bus Stop(KM) :</label></th>
            <th colSpan="12"><input type='text' name='DistanceFromBusStop' id='DistanceFromBusStop' value={DistanceFromBusStop} onChange={handleChange}></input><br></br></th>
          </tr>
          </table>
          <table className={styles.reportTable} style={{ marginBottom: '10px' }}>
          <tr>
            <th rowSpan={2} ><lable>2</lable></th>
            <th ><lable>C</lable></th>
            <th colSpan={4}><label for='nearestHospitalKm'>Nearest Hospital with(KM) :</label></th>
            <th colSpan="12"><input type='text' name='nearestHospitalKm' id='nearestHospitalKm' value={nearestHospitalKm} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><lable>D</lable></th>
            <th colSpan={4}><label for='nearestAirportKm'>Nearest Airport with KM:</label></th>
            <th colSpan="12"><input type='text' name='nearestAirportKm' id='nearestAirportKm' value={nearestAirportKm} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th ><lable>3</lable></th>
            <th colSpan={4}><label for="ClassofLocality">Class of Locality :</label></th>
            <th colSpan="13"><input list="Class of Locality" name='ClassOfLocality' id='ClassOfLocality' value={ClassOfLocality} onChange={handleChange} />
              <datalist id="Class of Locality">
                <option value="High-end Class"></option>
                <option value="Upper-Mid-end Class"></option>
                <option value="Mid-end Class"></option>
                <option value="Lower Class"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th ><lable>4</lable></th>
            <th colSpan={4}><label for="TypeofRoad">Type of Road :</label></th>
            <th colSpan="4"><input list="Type of Road" name='TypeOfRoad' id='TypeOfRoad' value={TypeOfRoad} onChange={handleChange} />
              <datalist id="Type of Road">
                <option value="Concrete"></option>
                <option value="Tar"></option>
                <option value="WBM"></option>
                <option value="Pandhan Road"></option>
              </datalist></th>

            <th colSpan={4}><label for="Width of Road(Fit)">Width of Road :(Fit)</label></th>
            <th colSpan="5"><input list="Width of Road(Fit)" name='WidthOfRoad' id='WidthOfRoad' value={WidthOfRoad} onChange={handleChange} />
              <datalist id="Width of Road(Fit)">
                <option value="5 feet"></option>
                <option value="10 Feet"></option>
                <option value="15 fett"></option>
                <option value="20 feet"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th ><lable>5</lable></th>
            <th colSpan={5}><label htmlFor='PropertyIdentifiable'>Availability of Amenities such as Drinking water, Drainage Line, electricity, etc. and from. :</label></th>
            <th colSpan="12">
              <input list="PropertyIdentifiableList" name='PropertyIdentifiable' id='PropertyIdentifiable' value={PropertyIdentifiable} onChange={handleChange} />
              <datalist id="PropertyIdentifiableList">
                <option value='Yes'>AVAILABLE</option>
                <option value='No'>NOT AVAILABLE </option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th ><lable>C</lable></th>
            <th colSpan={17}><lable>Property details : </lable></th>
          </tr>
          <tr>
            <th ><lable>1</lable></th>
            <th colSpan={4}><label for='deliveryAgency'>Description of property :</label></th>
            <th colSpan="13"><input type='text' name='deliveryAgency' id='deliveryAgency' value={deliveryAgency} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>2</lable></th>
            <th colSpan={4}><label for='TypeofProperty'>Type of Property :</label></th>
            <th colSpan="13"><input list="TypeofProperty" name='typeOfProperty' id='typeOfProperty' value={typeOfProperty} onChange={handleChange} />
              <datalist id='TypeofProperty'>
                <option value="Flat"></option>
                <option value="Bungalow"></option>
                <option value="Row House"></option>
                <option value="Duplex"></option>
                <option value="Shop"></option>
                <option value="Godown"></option>
                <option value="Office"></option>
                <option value="Industrial"></option>
                <option value="Plot"></option>
                <option value="Under-Construction"></option>
              </datalist></th>
          </tr>
          <tr>
            <th ><lable>3</lable></th>
            <th colSpan={4}><label htmlFor="PropertyUsage">Property Usage :</label></th>
            <th colSpan="13">
              <input list="PropertyUsageList" name='PropertyUsage' id='PropertyUsage' value={PropertyUsage} onChange={handleChange} />
              <datalist id="PropertyUsageList">
                <option value="Residential">Residential</option>
                <option value="Shop">Shop</option>
                <option value="Gowdown">Gowdown</option>
                <option value="Office">Office</option>
                <option value="Industrial">Industrial</option>
                <option value="Plot">Plot</option>
                <option value="Commercial">Commercial</option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th ><lable>4</lable></th>
            <th colSpan={17}><lable>FOUR BOUNDARY</lable></th>
          </tr>
          <tr>
            <th rowSpan={5}><lable>4.1</lable></th>
            <th colSpan={4}><lable>Direction</lable></th>
            <th colSpan={7}><lable>As per site visit</lable></th>
            <th colSpan={6}><lable>As per Four Boundary Certificate</lable></th></tr>
          <tr>
            <th colSpan={4}><lable>North</lable></th>
            <td colSpan={7}><input for='North' type="text" placeholder='' id='North' className={styles.input} /></td>
            <td colSpan={6}> <input type="text" placeholder='' className={styles.input} /></td></tr>

          <tr>
            <th colSpan={4}><lable>South</lable></th>
            <td colSpan={7} ><input for='South' type="text" placeholder='' id='South' className={styles.input} /></td>
            <td colSpan={6} > <input type="text" placeholder='' className={styles.input} /></td></tr>
          <tr>
            <th colSpan={4}><lable>East</lable></th>
            <td colSpan={7}><input for='East' type="text" placeholder='' id='East' className={styles.input} /></td>
            <td colSpan={6}> <input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4}><lable>West</lable></th>
            <td colSpan={7} ><input for='Wes' type="text" placeholder='' id='West' className={styles.input} /></td>
            <td colSpan={6} > <input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th ><label>4.2</label></th>
            <td colSpan={4}><label htmlFor='BoundariesMatching'>Boundaries Matching :</label></td>
            <th colSpan="13"><input list='Boundaries Matching' type='text' name='BoundariesMatching' id='BoundariesMatching' value={BoundariesMatching} onChange={handleChange} />
              <datalist id="Boundaries Matching">
                <option value="Yes"></option>
                <option value="No"></option>
              </datalist></th></tr>

          <tr>
            <th ><lable>5</lable></th>
            <th colSpan={4}><label htmlFor='PropertyDemarcatedSeparatly'>Plot demarcated at site:</label></th>
            <th colSpan="13">
              <input list="PropertyDemarcatedSeparatlyList" name='PropertyDemarcatedSeparatly' id='PropertyDemarcatedSeparatly' value={PropertyDemarcatedSeparatly} onChange={handleChange} />
              <datalist id="PropertyDemarcatedSeparatlyList">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
          </tr>
          <tr>
            <th ><lable>D</lable></th>
            <th colSpan={17}><lable>Structural details</lable></th>
          </tr>
          <tr>
            <th ><lable>1</lable></th>
            <th colSpan={4}><label for="Type of Structure">Type of Structure :</label></th>
            <th colSpan="13"><input list="Type of Structure" name='TypeOfStructure' id='TypeOfStructure' value={TypeOfStructure} onChange={handleChange} />
              <datalist id="Type of Structure">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value="Steel Structure with bricks wall And AC Sheet roofing"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th ><lable>2</lable></th>
            <th colSpan={4}><label htmlFor="NoOfFloors">No. of floors as per site and as per Plan :</label></th>
            <th colSpan="13">
              <input list='NoOfFloors' name='NoOfFloors' id='NoOfFloors' value={NoOfFloors} onChange={handleChange} />
              <datalist id="NoOfFloors">
                <option value="Ground + one">Ground + one</option>
                <option value="Ground + two">Ground + two</option>
                <option value="Ground + Three">Ground + Three</option>
              </datalist></th>
          </tr>
          <tr>
            <th ><lable>3</lable></th>
            <th colSpan={4}><label htmlFor='noOfWings'>No. of wings :</label></th>
            <th colSpan="13"><input type='text' name='noOfWings' id='noOfWings' value={noOfWings} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th ><lable>4</lable></th>
            <th colSpan={4}><label htmlFor='noOfFlatsPerFloor'>No. of flats on each floor & Position of Unit :</label></th>
            <th colSpan="13"><input type='number' name='noOfFlatsPerFloor' id='noOfFlatsPerFloor' value={noOfFlatsPerFloor} onChange={handleChange}></input><br></br></th>
          </tr>
              <tr>
            <th ><lable>5</lable></th>
            <th colSpan={4}><label htmlFor='noOfLiftsInBuilding'>No. of lifts in Building </label></th>
            <th colSpan="13"><input type='number' name='noOfLiftsInBuilding' id='noOfLiftsInBuilding' value={noOfLiftsInBuilding} onChange={handleChange}></input><br></br></th>
          </tr></table>

          <table className={styles.reportTable} style={{ marginBottom: '10px' }}>
        
          <tr>
            <th ><lable>6</lable></th>
            <th colSpan={17}><lable> Stage of Construction (For Details Please refer Schedule I - only for under construction Properties )</lable></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='lable'>% Completion :</label></th>
            <th colSpan="5"><input type='text' name='PercentageCompletion' id='PercentageCompletion' value={PercentageCompletion} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='stageOfConstructionUnnatti'>Recommended Construction Value :</label></th>
            <th colSpan="5"><input type='text' name='stageOfConstructionUnnatti' id='stageOfConstructionUnnatti' value={stageOfConstructionUnnatti} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>7</lable></th>
            <th colSpan={4}><label htmlFor='PresentAge'>Present Age of the property in yrs :</label></th>
            <th colSpan="13"><input type='number' name='PresentAge' id='PresentAge' value={PresentAge} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><lable>8</lable></th>
            <th colSpan={4}><label htmlFor='FuturePhysicalLife'>Future life of the property :</label></th>
            <th colSpan="13"><input type='number' name='FuturePhysicalLife' id='FuturePhysicalLife' value={FuturePhysicalLife} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th ><lable>9</lable></th>
            <th colSpan={4}><label htmlFor="ExternalFinishing">Quality of construction :</label></th>
            <th colSpan="13">
              <input list="ExternalFinishingList" name='ExternalFinishing' id='ExternalFinishing' value={ExternalFinishing} onChange={handleChange} />
              <datalist id="ExternalFinishingList">
                <option value="Average">Average</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Very Good">Very Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist>
            </th>
          </tr>

          <tr>
            <th ><label>E</label></th>
            <th colSpan={17}><label>Documents details (Complete Details is to be mentioned)</label></th>
          </tr>
          <tr>
            <th ><label>1</label></th>
            <th colSpan={10}><label htmlFor='PropertyOwner'>Sale Deed or Agreement for Sale or any other, Etc.
              ( Input the details such as Agreement between, Dated,
              Regd. No., Sro No., Agreement Amount ) :</label></th>
            <th colSpan="7"><input type='text' name='PropertyOwner' id='PropertyOwner' value={PropertyOwner} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><label>2</label></th>
            <th colSpan={10}><label htmlFor='CommencementCertificate'>Construction Permission (with Authority name & Sanction No.):</label></th>
            <th colSpan="7"><input type='text' name='CommencementCertificate' id='CommencementCertificate' value={CommencementCertificate} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><label>3</label></th>
            <th colSpan={5}><label htmlFor='CompletionCertificate'>Completion Certificate (with Authority name & Sanction No.):</label></th>
            <th colSpan="12"><input type='text' name='CompletionCertificate' id='CompletionCertificate' value={CompletionCertificate} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><label>4</label></th>
            <th colSpan={5}><label htmlFor='BuildingSanctionApprovedPlanDetails'>Approved Building Plan ( with Sanction No & Date ) :</label></th>
            <th colSpan="12"><input type='text' name='BuildingSanctionApprovedPlanDetails' id='BuildingSanctionApprovedPlanDetails' value={BuildingSanctionApprovedPlanDetails} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th ><label>5</label></th>
            <th colSpan={5}><label for="Status Holding">Land freehold or leasehold :</label></th>
            <th colSpan="12"><input list="Status Holding" name='statusHolding' id='statusHolding' value={statusHolding} onChange={handleChange} />
              <datalist id="Status Holding">
                <option value="Free Hold"></option>
                <option value="Lease Holding"></option>
              </datalist></th>
          </tr>


          <tr>
            <th ><label>6</label></th>
            <th colSpan={5}><label htmlFor='OtherDocuments'>Other Documents :</label></th>
            <th colSpan="12"><input type='text' name='OtherDocuments' id='OtherDocuments' value={OtherDocuments} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><label>7</label></th>
            <th  colSpan={2}><label>RERA </label></th>

            <th colSpan={4}><label for='subLocality'>Applicable / Not Applicable:</label></th>
            <th colSpan="4"><input list="Sub-Locality" name='subLocality' id='subLocality' value={subLocality} onChange={handleChange} />
              <datalist id="Sub-Locality">
                <option value="Applicable"></option>
                <option value=" Not Applicable"></option>
              </datalist><br></br></th>
            <th colSpan={2}><label htmlFor='regNo'>REG No :</label></th>
            <th colSpan="5"><input type='text' name='regNo' id='regNo' value={regNo} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th ><label>F</label></th>
            <th colSpan={17} ><label>Valuation</label></th>
          </tr>
          <tr>
            <th ><label>1</label></th>
            <th colSpan={4}><label for='readyReckonerRate'>Ready Reckoner Rate:</label></th>
            <th colSpan="13"><input type='text' name='readyReckonerRate' id='readyReckonerRate' value={readyReckonerRate} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><label>2</label></th>
            <th colSpan={4}><label htmlFor='RateRangeofinthelocality(RSpersq.ft.)'>Market rates (Range) of properties in the vicinity and surrounding area  :</label></th>
            <th colSpan="13"><input type='text' name='RateRangeofinthelocality(RSpersq.ft.)' id='RateRangeofinthelocality(RSpersq.ft.)' value={formData['RateRangeofinthelocality(RSpersq.ft.)'] ?? formData.RateRangeofinthelocality ?? ''} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><label>3</label></th>
            <th colSpan={4}><label for='inquiriesMadeFrom'>Inquiries made from </label></th>
            <th colSpan="13"><input type='text' name='inquiriesMadeFrom' id='inquiriesMadeFrom' value={inquiriesMadeFrom} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={18}><label>The valuation of the property is as Follow ( Based on details available & provided) :-</label></th>
          </tr>
          <tr>
            <th ><label>G</label></th>
            <th colSpan={17}><label>Area details for Land & Building (Min. Area to be consider for Valuation )</label></th>
          </tr>
          <tr>
            <th ><label>1</label></th>
            <th colSpan={4}><label for='landAreaBuaApprovedPlan'>Land Area & BUA as per Approved Plan (Sq. Ft.)</label></th>
            <th colSpan="13"><input type='text' name='landAreaBuaApprovedPlan' id='landAreaBuaApprovedPlan' value={landAreaBuaApprovedPlan} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><label>2</label></th>
            <th colSpan={4}><label for='landAreaBuaDocument'>Land Area & BUA as per Document. (Sq. Ft.)</label></th>
            <th colSpan="13"><input type='text' name='landAreaBuaDocument' id='landAreaBuaDocument' value={landAreaBuaDocument} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><label>3</label></th>
            <th colSpan={4}><label for='landAreaBuaSiteMeasurement'>Land Area & BUA as per Site Measurement (Sq. Ft.)  </label></th>
            <th colSpan="13"><input type='text' name='landAreaBuaSiteMeasurement' id='landAreaBuaSiteMeasurement' value={landAreaBuaSiteMeasurement} onChange={handleChange}></input><br></br></th>
          </tr>

          </table>
          <table>

          <tr>
            <th ><label>4</label></th>
            <th colSpan={4}><label for='areaConsideredForValuation'>Area Considered for Valuation (Sq. Ft.) based on ---- </label></th>
            <th colSpan="13"><input type='text' name='areaConsideredForValuation' id='areaConsideredForValuation' value={areaConsideredForValuation} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><label>5</label></th>
            <th colSpan={4}><label for='Streetonwhichpropertyislocated'>Deviation from sanction plan/building byelaws (if any) :</label></th>
            <th colSpan="13"><input type='text' name='Streetonwhichpropertyislocated' id='Streetonwhichpropertyislocated' value={Streetonwhichpropertyislocated} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><label>6</label></th>
            <th colSpan={4}><label for="AnyriskofDemolition">Any risk of Demolition :</label></th>
            <th colSpan="13"><input list="Any risk of Demolition" name='AnyRiskOfDemolition' id='AnyRiskOfDemolition' value={AnyRiskOfDemolition} onChange={handleChange} />
              <datalist id="Any risk of Demolition">
                <option value="Low"></option>
                <option value="High"></option>
              </datalist><br></br></th>
          </tr>

          <tr>
            <th ><label>H</label></th>
            <th colSpan={17}><label>Valuation - By Land & Building Method :</label></th>
          </tr>
          <tr>
            <th rowSpan={2} ><lable>1</lable></th>
            <th colSpan={4}><lable>Land area (Sq. Ft.)</lable></th>
            <th colSpan={4}><lable>Rate adopted / (Sq. Ft.)</lable></th>
            <th colSpan={4}><lable>Land Value(RS)</lable></th>
            <th colSpan={5}><lable>Remark (If any)</lable></th>
          </tr>
          <tr>
            <td colSpan={4}> <input type="text" name="LandAreaSqFt" value={LandAreaSqFt} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="RateAdoptedSqFt" value={RateAdoptedSqFt} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="LandValue" value={LandValue} onChange={handleChange} placeholder='' className={styles.input} readOnly style={{backgroundColor:'#f0f0f0', cursor:'not-allowed'}} /></td>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th rowSpan={7} ><lable>2</lable></th>
            <th colSpan={5}><lable>Built up area (Sq. Ft.)</lable></th>
            <th colSpan={4} ><lable>Rate adopted / (Sq. Ft.)</lable></th>
            <th colSpan={4}><lable>Stage of Construction</lable></th>
            <th colSpan={4}><lable>Building value</lable></th>
          </tr>
        
          <tr>
            <th colSpan={2} ><lable>BASEMENT</lable></th>
            <td colSpan={3}> <input type="text" name="BuiltUpArea_BASEMENT" value={BuiltUpArea_BASEMENT} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="RateAdopted_BASEMENT" value={RateAdopted_BASEMENT} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="StageOfConstruction_BASEMENT" value={StageOfConstruction_BASEMENT} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="BuildingValue_BASEMENT" value={BuildingValue_BASEMENT} onChange={handleChange} placeholder='' className={styles.input} readOnly style={{backgroundColor:'#f0f0f0', cursor:'not-allowed'}} /></td>
          </tr>

          <tr>
            <th colSpan={2} ><lable>G.F.</lable></th>
            <td colSpan={3}> <input type="text" name="BuiltUpArea_GF" value={BuiltUpArea_GF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="RateAdopted_GF" value={RateAdopted_GF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="StageOfConstruction_GF" value={StageOfConstruction_GF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="BuildingValue_GF" value={BuildingValue_GF} onChange={handleChange} placeholder='' className={styles.input} readOnly style={{backgroundColor:'#f0f0f0', cursor:'not-allowed'}} /></td>
          </tr>
          <tr>
            <th colSpan={2}><lable>F.F</lable></th>
            <td colSpan={3}> <input type="text" name="BuiltUpArea_FF" value={BuiltUpArea_FF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="RateAdopted_FF" value={RateAdopted_FF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="StageOfConstruction_FF" value={StageOfConstruction_FF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="BuildingValue_FF" value={BuildingValue_FF} onChange={handleChange} placeholder='' className={styles.input} readOnly style={{backgroundColor:'#f0f0f0', cursor:'not-allowed'}} /></td>
          </tr>

          <tr>
            <th colSpan={2} ><lable>S.F</lable></th>
            <td colSpan={3}> <input type="text" name="BuiltUpArea_SF" value={BuiltUpArea_SF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="RateAdopted_SF" value={RateAdopted_SF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="StageOfConstruction_SF" value={StageOfConstruction_SF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="BuildingValue_SF" value={BuildingValue_SF} onChange={handleChange} placeholder='' className={styles.input} readOnly style={{backgroundColor:'#f0f0f0', cursor:'not-allowed'}} /></td>
          </tr>

          <tr>
            <th colSpan={2} ><lable>T.F</lable></th>
            <td colSpan={3}> <input type="text" name="BuiltUpArea_TF" value={BuiltUpArea_TF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="RateAdopted_TF" value={RateAdopted_TF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="StageOfConstruction_TF" value={StageOfConstruction_TF} onChange={handleChange} placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" name="BuildingValue_TF" value={BuildingValue_TF} onChange={handleChange} placeholder='' className={styles.input} readOnly style={{backgroundColor:'#f0f0f0', cursor:'not-allowed'}} /></td>
          </tr>
          <tr>
            <th colSpan={13}><lable>Total</lable></th>
            <td colSpan={4}> <input type="text" name="BuildingValueTotal" value={BuildingValueTotal} onChange={handleChange} placeholder='' className={styles.input} readOnly style={{backgroundColor:'#f0f0f0', cursor:'not-allowed'}} /></td>
          </tr>

          <tr>
            <th ><lable>3</lable></th>
            <th colSpan={5}><label htmlFor='TotalFairMarketValuePresent'>Fair Market Value of the Property as on Present Stage of Construction (1+2) :</label></th>
            <th colSpan="12"><input type='text' name='TotalFairMarketValuePresent' id='TotalFairMarketValuePresent' value={TotalFairMarketValuePresent} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>4</lable></th>
            <td colSpan={5}><label htmlFor='totalValueBuildingCompleted'>Total value of Building after 100% Completed. :</label></td>
            <td colSpan="12"><input type='text' name='totalValueBuildingCompleted' id='totalValueBuildingCompleted' value={totalValueBuildingCompleted} onChange={handleChange}></input><br></br></td>
          </tr>


          <tr>
            <th ><lable>5</lable></th>
            <th colSpan={5}><label for='name'> Fair Market Value of the Property after 100% Completed (1+4)</label></th>
            <th colSpan="12"><input type='text' name='TotalFairMarketValue' id='TotalFairMarketValue' value={TotalFairMarketValue} onChange={handleChange} readOnly style={{backgroundColor:'#f0f0f0', cursor:'not-allowed'}}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>6</lable></th>
            <th colSpan={5}><label for='name'>Forced Sale Value ( 90% ) on Present Fair Market Value :</label></th>
            <th colSpan="12"><input type='text' name='TotalRealizableValuePresent' id='TotalRealizableValuePresent' value={TotalRealizableValuePresent} onChange={handleChange} readOnly style={{backgroundColor:'#f0f0f0', cursor:'not-allowed'}}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>7</lable></th>
            <th colSpan={5}><label for='name'>Forced/Distress sale value (80%) on Present Fair Market Value.  :</label></th>
            <th colSpan="12"><input type='text' name='TotalForcedDistressedValuePresents' id='TotalForcedDistressedValuePresents' value={TotalForcedDistressedValuePresents} onChange={handleChange} readOnly style={{backgroundColor:'#f0f0f0', cursor:'not-allowed'}}></input><br></br></th>

          </tr>
          <tr>
            <th ><lable>I</lable></th>
            <th colSpan={5}><label for='constructionEstimateByCustomer'>Construction estimate given by the customer :</label></th>
            <th colSpan="12"><input type='text' name='constructionEstimateByCustomer' id='constructionEstimateByCustomer' value={constructionEstimateByCustomer} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>II</lable></th>
            <th colSpan={5}><label for='justifiedValueOfBuilding'>Justified Value of the Building :</label></th>
            <th colSpan="12"><input type='text' name='justifiedValueOfBuilding' id='justifiedValueOfBuilding' value={justifiedValueOfBuilding} onChange={handleChange}></input><br></br></th>
          </tr></table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th ><lable>I</lable></th>
            <th colSpan={17}><label>Area details for flat/shop/office/floor (Min. Area to be consider for Valuation )</label></th>
          </tr>

          <tr>
            <th ><lable>1</lable></th>
            <td colSpan={4}><label htmlFor='areaAsPerApprovedPlan'>Area as per Approved Plan (Carpet) (Sq. Ft.):</label></td>
            <td colSpan="13"><input type='text' name='areaAsPerApprovedPlan' id='areaAsPerApprovedPlan' value={areaAsPerApprovedPlan} onChange={handleChange}></input></td>
          </tr>
          <tr>
            <th ><lable>2</lable></th>
            <td colSpan={4}><label htmlFor='areaAsPerSiteMeasurement'>Area as per Site Measurement (Carpet) (Sq. Ft.):</label></td>
            <td colSpan="13"><input type='text' name='areaAsPerSiteMeasurement' id='areaAsPerSiteMeasurement' value={areaAsPerSiteMeasurement} onChange={handleChange}></input></td>
          </tr>

          <tr>
            <th ><lable>3</lable></th>
            <td colSpan={4}><label htmlFor='areaAsPerDocument'>Area as per Document (Capert/BUA/SBUA) (Sq. Ft.)</label></td>
            <td colSpan="13"><input type='text' name='areaAsPerDocument' id='areaAsPerDocument' value={areaAsPerDocument} onChange={handleChange}></input></td>
          </tr>
          <tr>
            <th ><lable>4</lable></th>
            <td colSpan={4}><label htmlFor='superBuiltUpArea'>Super Built up Area (Sq. Ft.) based on ----(Derive the calculation)</label></td>
            <td colSpan="13"><input type='text' name='superBuiltUpArea' id='superBuiltUpArea' value={superBuiltUpArea} onChange={handleChange}></input></td>
          </tr>
          <tr>
            <th ><lable>5</lable></th>
            <td colSpan={4}><label htmlFor='deviationFromSanctionPlan'>Deviation from sanction plan/building byelaws (if any)</label></td>
            <td colSpan="13"><input type='text' name='deviationFromSanctionPlan' id='deviationFromSanctionPlan' value={deviationFromSanctionPlan} onChange={handleChange}></input></td>
          </tr>
          <tr>
            <th ><lable>6</lable></th>
            <th colSpan={4}><label for="Degree of Risk Associated">Risk of demolition (valuers views)(Nill, Low/High/Medium):</label></th>
            <th colSpan="13"><input list="Degree of Risk Associated" name='DegreeOfRiskAssociated' id='DegreeOfRiskAssociated' value={DegreeOfRiskAssociated} onChange={handleChange} />
              <datalist id="Degree of Risk Associated">
                <option value="Nill"></option>
                <option value="Low"></option>
                <option value="High"></option>
                <option value="Medium"></option>
              </datalist></th>
          </tr>

          <tr>
            <th ><lable>J</lable></th>
            <th colSpan={17} ><lable>Valuation - By Sales Comparison Approach</lable></th>
          </tr>
          <tr>
            <th colSpan={4} ><lable>Super Built-Up Area (Sq. Ft.)</lable></th>
            <th colSpan={4} ><lable>Rate adopted</lable></th>
            <th colSpan={5} ><lable>Other Amenities</lable></th>
            <th colSpan={5} ><lable>Present Market value</lable></th>
          </tr>
          <tr>
            <td colSpan={4}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th ><lable>1</lable></th>
            <th colSpan={4}><label for='fairMarketValueAfterCompletion'>Fair Market Value of the property after 100% Completed :</label></th>
            <th colSpan="13"><input type='text' name='fairMarketValueAfterCompletion' id='fairMarketValueAfterCompletion' value={fairMarketValueAfterCompletion} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th ><lable>2</lable></th>
            <th colSpan={4}><label for='constructionStageUnnatti'>Stage of Construction :</label></th>
            <th colSpan="13"><input type='text' name='constructionStageUnnatti' id='constructionStageUnnatti' value={constructionStageUnnatti} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th ><lable>3</lable></th>
            <th colSpan={4}><label for='lable'>Fair Market Value of the Property as on Present Stage of Construction. :</label></th>
            <th colSpan="13"><input type='text' name='TotalRealizableValuePresents' id='TotalRealizableValuePresents' value={TotalRealizableValuePresents} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><lable>4</lable></th>
            <th colSpan={4}><label for='forcedSaleValue90AfterCompletion'>Forced Sale Value ( 90% ) on Present Fair Market Value :</label></th>
            <th colSpan="13"><input type='text' name='forcedSaleValue90AfterCompletion' id='forcedSaleValue90AfterCompletion' value={forcedSaleValue90AfterCompletion} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>5</lable></th>
            <th colSpan={4}><label for='TotalForcedDistressedValueSales'>Forced/Distress sale value (80%) on Present Fair Market Value.  :</label></th>
            <th colSpan="13"><input type='text' name='TotalForcedDistressedValueSales' id='TotalForcedDistressedValueSales' value={formData.TotalForcedDistressedValueSales ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>6</lable></th>
            <th colSpan={4}><label for='replacementValueInsurance'>Replacement value for insurance purposes :</label></th>
            <th colSpan="13"><input type='text' name='replacementValueInsurance' id='replacementValueInsurance' value={replacementValueInsurance} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><lable>K</lable></th>
            <th colSpan={4}><label for='observationIfAny'>Observation (if any) :</label></th>
            <th colSpan="13"><input type='text' name='observationIfAny' id='observationIfAny' value={observationIfAny} onChange={handleChange}></input><br></br></th>
          </tr></table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th ><lable>L</lable></th>
            <th colSpan="17"><name>Remarks/Observation :</name></th></tr>
            {[1, 2, 3, 4, 5].map(n => (
              <tr key={n}>
                <th colSpan={2}><label htmlFor={`Remark${n}`}>Remark {n} :</label></th>
                <th colSpan={16}>
                  <input type="text" id={`Remark${n}`} name={`remark${n}`} list={`Remark${n}List`} value={formData[`remark${n}`] || ''} onChange={handleChange} />
                  <datalist id={`Remark${n}List`}>
                    <option value="" />
                    <option value="Address - " />
                    <option value="Area " />
                    <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II, Commencement Certificate, Approved Drawing plan" />
                    <option value="Unit number, Name plate and society board is not displayed on site. Property is identified  through Person met at the site" />
                  </datalist>
                  <br />
                </th>
              </tr>
            ))}
          
          <tr>
            <th ><lable>L</lable></th>
            <th colSpan={17} ><lable>MARKETABILITY : </lable></th>
          </tr>
          <tr>
            <th ><lable>1</lable></th>
            <td colSpan={4}><label htmlFor='AdoptedRate'>For sale (Mention the period) :</label></td>
            <td colSpan="13"><input type='text' name='AdoptedRate' id='AdoptedRate' value={AdoptedRate} onChange={handleChange}></input><br></br></td>
          </tr>
          <tr>
            <th ><lable>2</lable></th>
            <th colSpan={4}><label for='estimatedRentalIncome'>For lease & estimated rental Income :</label></th>
            <th colSpan="13"><input type='text' name='estimatedRentalIncome' id='estimatedRentalIncome' value={estimatedRentalIncome} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><lable>N</lable></th>
            <th colSpan={17} ><lable>Declaration</lable></th>
          </tr>
          <tr>
            <th ><lable>1</lable></th>
            <th colSpan={17}>
            <p>Property was Inspected by our Engineer  <td colSpan={3}> <input type="text" placeholder='' className={styles.input} /></td> , who has personally inspected the property on  <td colSpan={3}> <input type="text" placeholder='' className={styles.input} /></td></p></th>
          </tr>
          <tr>
            <th ><lable>2</lable></th>
            <th colSpan={17}>
            <p> I have no direct or indirect interest in the property valued.</p></th>
          </tr>
          <tr>
            <th ><lable>3</lable></th>
            <th colSpan={17}>
            <p>Information furnished in the report is true and correct to the best of my knowledge and belief.</p></th>
          </tr>
          <tr>
            <th ><lable>4</lable></th>
            <th colSpan={17}>
            <p>Documents to be verified at your end to ascertain the right title & areas. </p></th>
          </tr>
          <tr>
            <th ><lable>5</lable></th>
            <th colSpan={17}>
            <p>Fair market value indicated in the report is an opinion of the value prevailing on the date of the said report and is based on market feedback on values of similar properties. Client is free to obtain other independent opinions on the same. Fair, market value of such properties/localities may increase or decrease, depending on the future market conditions & scenarios. This report does not certify or confirm any ownership or title of the property that has been value</p></th>
          </tr>
          <tr>
            <th ><lable>6</lable></th>
            <th colSpan={17}>
            <p>Validity of this report is for 45 days from date.</p></th>
          </tr>
          <tr>
            <th ><lable>7</lable></th>
            <th colSpan={17}>
            <p>Area considered for valuation are as per Norms & ByLaws.</p></th>
          </tr>

          <br></br>
          <br></br>
          <br></br>
          <br></br>
          <br></br>
          <br></br>
          
          
              <tr>
                <th colSpan={4} style={{textAlign:'left'}}><label htmlFor='unnattiPlace'>Place :</label></th>
                <th colSpan={5}><input type='text' name='unnattiPlace' id='unnattiPlace' value={unnattiPlace} onChange={handleChange} style={{width:'100%'}}></input></th>
                <th colSpan={4} style={{textAlign:'left', paddingLeft:'20px'}}><label htmlFor='unnattiDate'>Date ::</label></th>
                <th colSpan={5}><input type='text' name='unnattiDate' id='unnattiDate' value={unnattiDate} onChange={handleChange} style={{width:'100%'}}></input></th></tr>
                <tr>
                <th colSpan={18} ><label style={{margin:0}}>VASTUVISHWA</label></th>
              </tr>
          <tr> <th colSpan={2}><label for='listOfPhotographs'>List of Photographs:</label></th>
          <th colSpan="16"><input type='text' name='listOfPhotographs' id='listOfPhotographs' value={listOfPhotographs} onChange={handleChange}></input></th></tr>
          <tr>
            <th colSpan={4}><label for='unnattiApplicantsName'>Name of current applicant :</label></th>
           <th colSpan="14"><input type='text' name='applicantsName' id='applicantsName' value={applicantsName} onChange={handleChange}></input></th>
          </tr>
          <tr>
             <th colSpan={4}><label for='unnattiAddressAsPerActualSite'>Property address (on inspection) with Pin code :</label></th>
             <th colSpan="14"><input type='text' name='addressAsPerActualSite' id='addressAsPerActualSite' value={addressAsPerActualSite} onChange={handleChange}></input></th>
          </tr></table>
            
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
            
          <tr>
            <td colSpan="18">
              <label>{formData.Uploadphotosatelitemap_label || 'Satellite Map'}:</label>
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

          <tr><td colSpan="18"><label>PHOTOGRAPHS OF PROPERTY:</label></td></tr>

          <tr>
            <td colSpan="9">
              <label>{formData.UploadphotoHall_label || 'Hall'}:</label>
              {formData.UploadphotoHall ? (
                <div>
                  <img src={formData.UploadphotoHall} alt={formData.UploadphotoHall_label || 'Hall'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoHall')} className={styles.deletePhotoButton}>Delete Photo</button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoHall'>Upload photo Hall:</label>
                  <input type='file' name='UploadphotoHall' id='UploadphotoHall' onChange={handleFileChange} />
                </>
              )}
            </td>
            <td colSpan="9">
              <label>{formData.UploadphotoKichen_label || 'Kitchen'}:</label>
              {formData.UploadphotoKichen ? (
                <div>
                  <img src={formData.UploadphotoKichen} alt={formData.UploadphotoKichen_label || 'Kitchen'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoKichen')} className={styles.deletePhotoButton}>Delete Photo</button>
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
              <label>{formData.UploadphotoBedroom_label || 'Bedroom'}:</label>
              {formData.UploadphotoBedroom ? (
                <div>
                  <img src={formData.UploadphotoBedroom} alt={formData.UploadphotoBedroom_label || 'Bedroom'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoBedroom')} className={styles.deletePhotoButton}>Delete Photo</button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoBedroom'>Upload photo Bedroom:</label>
                  <input type='file' name='UploadphotoBedroom' id='UploadphotoBedroom' onChange={handleFileChange} />
                </>
              )}
            </td>
            <td colSpan="9">
              <label>{formData.UploadphotoOtherRoom_label || 'Other Room'}:</label>
              {formData.UploadphotoOtherRoom ? (
                <div>
                  <img src={formData.UploadphotoOtherRoom} alt={formData.UploadphotoOtherRoom_label || 'Other Room'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoOtherRoom')} className={styles.deletePhotoButton}>Delete Photo</button>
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
              <label>{formData.UploadphotoOtherPhoto_label || 'Other Photo'}:</label>
              {formData.UploadphotoOtherPhoto ? (
                <div>
                  <img src={formData.UploadphotoOtherPhoto} alt={formData.UploadphotoOtherPhoto_label || 'Other Photo'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoOtherPhoto')} className={styles.deletePhotoButton}>Delete Photo</button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoOtherPhoto'>Upload photo other photo:</label>
                  <input type='file' name='UploadphotoOtherPhoto' id='UploadphotoOtherPhoto' onChange={handleFileChange} />
                </>
              )}
            </th>
            <th colSpan="9">
              <label>{formData.UploadphotoExternalPhoto_label || 'External Photo'}:</label>
              {formData.UploadphotoExternalPhoto ? (
                <div>
                  <img src={formData.UploadphotoExternalPhoto} alt={formData.UploadphotoExternalPhoto_label || 'External Photo'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoExternalPhoto')} className={styles.deletePhotoButton}>Delete Photo</button>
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
              <label>{formData.UploadphotoFrontSite_label || 'Front Site'}:</label>
              {formData.UploadphotoFrontSite ? (
                <div>
                  <img src={formData.UploadphotoFrontSite} alt={formData.UploadphotoFrontSite_label || 'Front Site'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoFrontSite')} className={styles.deletePhotoButton}>Delete Photo</button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoFrontSite'>Upload photo front site:</label>
                  <input type='file' name='UploadphotoFrontSite' id='UploadphotoFrontSite' onChange={handleFileChange} />
                </>
              )}
            </th>
            <th colSpan="9">
              <label>{formData.UploadphotoRoadSite_label || 'Road Site'}:</label>
              {formData.UploadphotoRoadSite ? (
                <div>
                  <img src={formData.UploadphotoRoadSite} alt={formData.UploadphotoRoadSite_label || 'Road Site'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoRoadSite')} className={styles.deletePhotoButton}>Delete Photo</button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoRoadSite'>Upload photo road site:</label>
                  <input type='file' name='UploadphotoRoadSite' id='UploadphotoRoadSite' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>
          </table>
         
         <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th colSpan="9">
              <label>{formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'}:</label>
              {formData.UploadphotoSelfieWithProperty ? (
                <div>
                  <img src={formData.UploadphotoSelfieWithProperty} alt={formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoSelfieWithProperty')} className={styles.deletePhotoButton}>Delete Photo</button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoSelfieWithProperty'>Upload photo selfie with property:</label>
                  <input type='file' name='UploadphotoSelfieWithProperty' id='UploadphotoSelfieWithProperty' onChange={handleFileChange} />
                </>
              )}
            </th>
            <th colSpan="9">
              <label>{formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'}:</label>
              {formData.UploadphotoSelfieWithPerson ? (
                <div>
                  <img src={formData.UploadphotoSelfieWithPerson} alt={formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoSelfieWithPerson')} className={styles.deletePhotoButton}>Delete Photo</button>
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
