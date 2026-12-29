import React, { useMemo, useRef, useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { toast } from 'react-toastify'
import axios from 'axios'
import styles from '../IFL Finance/WesternFinance.module.css'
import quickStyles from '../../components/au small finance/Ausmallfinanceform.module.css'
import StageCalculater from '../../components/stage calculater/StageCalculater'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import logopng from '../../assets/logo.png'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export default function LaxmiIndiaFinanceFinalReport() {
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
      span.style.cssText = `display:inline-block;width:100%;padding:4px 6px;font-family:Arial,sans-serif;font-size:${input.style.fontSize || '13px'};font-weight:500;color:#000;background:#fff;border:none;box-sizing:border-box;line-height:1.4;white-space:pre-wrap;word-break:break-word;`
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
          scale: 1.5, useCORS: true, allowTaint: false, backgroundColor: '#ffffff', logging: false,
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
            pdf.addImage(sliceCanvas.toDataURL('image/jpeg', 0.75), 'JPEG', margin, margin, contentWidthMm, slicePx / pxPerMm, undefined, 'FAST')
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

      // â”€â”€ Section 6 auto-calc: VALUE = AREA Ã— RATE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
      const sec6Pairs = [
        ['Sec6LandArea',       'Sec6LandRate',       'Sec6LandValue'],
        ['S6_Basement_Area',   'S6_Basement_Rate',   'S6_Basement_Value'],
        ['S6_GF_Area',         'S6_GF_Rate',         'S6_GF_Value'],
        ['S6_FF_Area',         'S6_FF_Rate',         'S6_FF_Value'],
        ['S6_SF_Area',         'S6_SF_Rate',         'S6_SF_Value'],
        ['S6_TF_Area',         'S6_TF_Rate',         'S6_TF_Value'],
        ['S6_4F_Area',         'S6_4F_Rate',         'S6_4F_Value'],
      ];
      sec6Pairs.forEach(([aKey, rKey, vKey]) => {
        if (name === aKey || name === rKey) {
          const aRaw = name === aKey ? value : prev[aKey];
          const rRaw = name === rKey ? value : prev[rKey];
          const hasInput = (aRaw !== '' && aRaw != null) || (rRaw !== '' && rRaw != null);
          const a = parseFloat(aRaw) || 0;
          const r = parseFloat(rRaw) || 0;
          updated[vKey] = hasInput ? (a * r).toFixed(2) : '';
        }
      });

      // â”€â”€ Section 7 (Market Value) auto-calc: VALUE = AREA Ã— RATE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
      const sec7Pairs = [
        ['Sec7LandArea',       'Sec7LandRate',       'Sec7LandValue'],
        ['S7_Basement_Area',   'S7_Basement_Rate',   'S7_Basement_Value'],
        ['S7_GF_Area',         'S7_GF_Rate',         'S7_GF_Value'],
        ['S7_FF_Area',         'S7_FF_Rate',         'S7_FF_Value'],
        ['S7_SF_Area',         'S7_SF_Rate',         'S7_SF_Value'],
        ['S7_TF_Area',         'S7_TF_Rate',         'S7_TF_Value'],
        ['S7_4F_Area',         'S7_4F_Rate',         'S7_4F_Value'],
      ];
      sec7Pairs.forEach(([aKey, rKey, vKey]) => {
        if (name === aKey || name === rKey) {
          const aRaw = name === aKey ? value : prev[aKey];
          const rRaw = name === rKey ? value : prev[rKey];
          const hasInput = (aRaw !== '' && aRaw != null) || (rRaw !== '' && rRaw != null);
          const a = parseFloat(aRaw) || 0;
          const r = parseFloat(rRaw) || 0;
          updated[vKey] = hasInput ? (a * r).toFixed(2) : '';
        }
      });

      // â”€â”€ Section 6 Total Cost of Property = DLC Value + all Market Values â”€â”€
      const s6ValueKeys = [
        'Sec6LandValue','S6_Basement_Value','S6_GF_Value',
        'S6_FF_Value','S6_SF_Value','S6_TF_Value','S6_4F_Value'
      ];
      if (s6ValueKeys.includes(name) || sec6Pairs.some(([a,r]) => name===a||name===r)) {
        const total = s6ValueKeys.reduce((sum, k) => sum + (parseFloat(updated[k] ?? prev[k]) || 0), 0);
        updated.S6_TotalCost = total.toFixed(2);
      }

      // â”€â”€ Section 7 Total Cost of Property = Market Rate + all Market Values â”€
      const s7ValueKeys = [
        'Sec7LandValue','S7_Basement_Value','S7_GF_Value',
        'S7_FF_Value','S7_SF_Value','S7_TF_Value','S7_4F_Value'
      ];
      if (s7ValueKeys.includes(name) || sec7Pairs.some(([a,r]) => name===a||name===r)) {
        const total = s7ValueKeys.reduce((sum, k) => sum + (parseFloat(updated[k] ?? prev[k]) || 0), 0);
        updated.S7_TotalCost = total.toFixed(2);
        // Conservative Values auto-calculate from S7_TotalCost
        updated.Conservative80 = (total * 0.80).toFixed(2);
        updated.Conservative70 = (total * 0.70).toFixed(2);
      }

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
  const LandValue = formData.LandValue || '';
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
        data-pdf-root="laxmiindiafinance"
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
        <table>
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
                    <div style={{ fontSize: '17px', color: '#444', lineHeight: 1.7, fontFamily: 'Arial, sans-serif' }}>
                      <div style={{ fontWeight: '600', color: '#1a1a2e', fontSize: '17px' }}>ENGG. PANKAJ SUDAM BAGUL B.E. CIVIL</div>
                      <div>REG.NO. NSK/CCT/34AB/PSB/337/42/CT-|/2020-2021</div>
                      <div>Email: SHRIKRISHNACONSULTANCY210@GMAIL.COM</div>
                      <div>MB.NO.  9730566537 / 7276113770</div>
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
            <th colSpan={18}> <label>LAXMI INDIA FINANCE LIMITED.</label></th>
          </tr>
          <tr>
            <th colSpan={18}> <label> Valuation Report</label></th>
          </tr>

          <tr>
            <th colSpan={4}> <label> Section 1.</label></th>
            <th colSpan={14}> <label> INFORMATION SHARED DURING ASSIGNMENT OF VALUATION..</label></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='dateOfTechnicalInitiation'>Date of Technical Initiation :</label></th>
            <th colSpan="5"><input type='text' name='dateOfTechnicalInitiation' id='dateOfTechnicalInitiation' value={dateOfTechnicalInitiation} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='TypeofProperty'>Property Title :</label></th>
            <th colSpan="5"><input list="TypeofProperty" name='typeOfProperty' id='typeOfProperty' value={typeOfProperty} onChange={handleChange} />
              <datalist id='TypeofProperty'>
                <option value="Flat"></option>
                <option value="House"></option>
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
            <th colSpan={4}><label for='proposalIdApplicationNo'>Lead Purposal Number  :</label></th>
            <th colSpan="5"><input type='text' name='proposalIdApplicationNo' id='proposalIdApplicationNo' value={proposalIdApplicationNo} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='transactionType'>Product :</label></th>
            <th colSpan="5"><input type='text' name='transactionType' id='transactionType' value={transactionType} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='applicantsName'>Name of Customer / Applicant :</label></th>
            <th colSpan="14"><input type='text' name='applicantsName' id='applicantsName' value={applicantsName} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='currentOwnerSellerName'>Ownership As per Doc's :</label></th>
            <th colSpan="14"><input type='text' name='currentOwnerSellerName' id='currentOwnerSellerName' value={currentOwnerSellerName} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='requestFrom'>Contact No. Of Customer </label></th>
            <th colSpan="5"><input type='text' name='requestFrom' id='requestFrom' value={requestFrom} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='requestedFrom'>Purpose of Valuation :</label></th>
            <th colSpan="5"><input type='text' name='requestedFrom' id='requestedFrom' value={requestedFrom} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label for="Status Holding">Lease Hold or Free Hold :</label></th>
            <th colSpan="5"><input list="Status Holding" name='statusHolding' id='statusHolding' value={statusHolding} onChange={handleChange} />
              <datalist id="Status Holding">
                <option value="Free Hold"></option>
                <option value="Lease Holding"></option>
              </datalist></th>
            <th colSpan={4}><label for='OccupationStatus'>Occupation Status :</label></th>
            <th colSpan="5"><input list="Occupation Status" name='OccupationStatus' id='OccupationStatus' value={OccupationStatus} onChange={handleChange} />
              <datalist id='Occupation Status'>
                <option value='SELF OCCUPIED'></option>
                <option value='Ranted'></option>
                <option value='Vacant'></option>
                <option value='Under-Construction'></option>
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={4} rowSpan={4}><label for='documentsProvided'>Documents as Provided :</label></th>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
            <th colSpan={4} rowSpan={4}><label for='documentsProvided'>BRANCH:</label></th>


            <td colSpan={5} rowSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4} rowSpan={2}><label for='documentsProvided'>PROPERTY ADDRESS:</label></th>
            <th colSpan={4}> <label for='addressAsPerLegalDocuments'>Address as per Legal documenst :</label></th>
            <th colSpan="10"> <input type='text' name='addressAsPerLegalDocuments' id='addressAsPerLegalDocuments' value={addressAsPerLegalDocuments} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='addressAsPerActualSite'>Address as per actual at site :</label></th>
            <th colSpan="10"><input type='text' name='addressAsPerActualSite' id='addressAsPerActualSite' value={addressAsPerActualSite} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan={4}> <label> Section 1.</label></th>
            <th colSpan={14}> <label> INFORMATION SHARED DURING ASSIGNMENT OF VALUATION..</label></th>
          </tr>
          <tr>
            <th colSpan={4}><label for="ClassofLocality">Type of locality :</label></th>
            <th colSpan="14"><input list="Class of Locality" name='ClassOfLocality' id='ClassOfLocality' value={ClassOfLocality} onChange={handleChange} />
              <datalist id="Class of Locality">
                <option value="RESIDENTAIL"></option>
                <option value="Industrial"></option>
                <option value="Commercial"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='branchNameId'>Distance from of Branch * :</label></th>
            <th colSpan="5"><input type='text' name='branchNameId' id='branchNameId' value={formData.branchNameId ?? ''} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='name'>Nearest Railway Station:</label></th>
            <th colSpan="5"> <input type='text' name='DistanceFromRailwayStation' id='DistanceFromRailwayStation' value={DistanceFromRailwayStation} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan={4}><label htmlFor='DistanceFromBusStop'>Nearest Bus Stand:</label></th>
            <th colSpan="5"><input type='text' name='DistanceFromBusStop' id='DistanceFromBusStop' value={DistanceFromBusStop} onChange={handleChange}></input><br></br></th>
            <th colSpan={4}><label for='name'>Nearest Hospital:</label></th>
            <th colSpan="5"><input type='text' name='DistanceFromMainMarket' id='DistanceFromMainMarket' value={DistanceFromMainMarket} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={13}><label for='addressAsPerTRF'>No. of houses/Mortgage Property /units (Approx) *:</label></th>
            <th colSpan="5"><input type='text' name='addressAsPerTRF' id='addressAsPerTRF' value={addressAsPerTRF} onChange={handleChange}></input><br></br></th>
          </tr>
          
          <tr>
            <th colSpan={13}><label for='totalDevelopmentSurrounding'>Total development in Surrounding  Mortgage Property (%) *:</label></th>
            <th colSpan="5"><input type='text' name='totalDevelopmentSurrounding' id='totalDevelopmentSurrounding' value={formData.totalDevelopmentSurrounding ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={13}><label for="localityClass">Type of  locality  (Lower Class/ Middle / Upper Middle):</label></th>
            <th colSpan="5"><input list="LocalityClassList" name='localityClass' id='localityClass' value={formData.localityClass ?? ''} onChange={handleChange} />
              <datalist id="LocalityClassList">
                <option value="Lower Class"></option>
                <option value=" Middle Class"></option>
                <option value="Upper Middle Class"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th colSpan={13}><label htmlFor='PropertyIdentifiable'>Any Negative to the Locality(Crematoriums,Slums,riot prone, gases, chemical hazards,Mining site,Waste dump sites,High Tension line etc.) :</label></th>
            <th colSpan="5">
              <input list="PropertyIdentifiableList" name='PropertyIdentifiable' id='PropertyIdentifiable' value={PropertyIdentifiable} onChange={handleChange} />
              <datalist id="PropertyIdentifiableList">
                <option value='Yes'>Yes</option>
                <option value='No'>No</option>
              </datalist>
            </th>
          </tr>
          </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th colSpan={4}><label >Distance from of Branch:</label></th>
            <th colSpan={4}><label >SUB REGISTRAR OFFICE:</label></th>
            <th colSpan={5} ><label >DLC RATE:</label></th>
            <th colSpan={5}><label >Location Name :</label></th>
          </tr>
          <tr>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5} ><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4} ><label > Seismic Zone:</label></th>
            <th colSpan={4} ><label > Cyclone Zone:</label></th>
            <th colSpan={5} ><label > Flood Zone :</label></th>
            <th colSpan={5} ><label > Landslide Zone :</label></th>
          </tr>
          <tr>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4}><label for="Width of Road(Fit)">Condition of Approach Road</label></th>
            <th colSpan="14"><input list="Width of Road(Fit)" name='WidthOfRoad' id='WidthOfRoad' value={WidthOfRoad} onChange={handleChange} />
              <datalist id="Width of Road(Fit)">
                <option value="5 feet"></option>
                <option value="10 Feet"></option>
                <option value="15 fett"></option>
                <option value="20 feet"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='NearestLandmark'>Near by Landmark:</label></th>
            <th colSpan="14"><input type='text' name='NearestLandmark' id='NearestLandmark' value={NearestLandmark} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4} ><label for='basicAmenitiesAvailable'>Whether basic amenities like water, electricity, road, sewerage, telephone are available ?:</label></th>
            <th colSpan="14"><input type='text' name='basicAmenitiesAvailable' id='basicAmenitiesAvailable' value={formData.basicAmenitiesAvailable ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}> <label> Section 3.</label></th>
            <th colSpan={14}> <label> Property Details.</label></th>
          </tr>
          <tr>
            <th rowSpan={2} colSpan={3}> <label> Area of land </label></th>
            <th colSpan={3}> <label>Area of Land (In sq.mtr) </label></th>
            <th colSpan={3}> <label>Area of Land ( In sq. yds) </label></th>
            <th colSpan={3}> <label> Area of Land ( In sq. ft.)</label></th>
            <th colSpan={3}> <label> Plinth area of Structure(in sq. mtr.)</label></th>
            <th colSpan={3}> <label> Built up area of Structure (in sq. mtr.)</label></th>
          </tr>
          <tr>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3} > <label>As per Site </label></th>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th colSpan={3}> <label> FLOOR </label></th>
            <th colSpan={2}> <label> BASEMENT </label></th>
            <th colSpan={2}> <label> G.F. </label></th>
            <th colSpan={2}> <label> F.F. </label></th>
            <th colSpan={2}> <label>S.F.  </label></th>
            <th colSpan={2}> <label> T.F. </label></th>
            <th colSpan={2}> <label> 4Th Floor </label></th>
            <th colSpan={3}> <label> TOTAL </label></th>

          </tr>
          <tr>
            <th colSpan={3}> <label>Actual Built up area of structure (sqr-ft)  </label></th>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3} > <label>Permissible Built up area of structure </label></th>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th colSpan={4}><label for='totalBuiltUpArea'>Total Built up area of Land in sqft. :</label></th>
            <th colSpan="14"><input type='text' name='totalBuiltUpArea' id='totalBuiltUpArea' value={formData.totalBuiltUpArea ?? ''} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='totalPermissibleBuiltUpArea'>Total Permissible Built up area of Land in sqft.:</label></th>
            <th colSpan="14"><input type='text' name='totalPermissibleBuiltUpArea' id='totalPermissibleBuiltUpArea' value={formData.totalPermissibleBuiltUpArea ?? ''} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="PropertyUsage">Usage ( Residential / Partly Commercial / Fully Commercial ):</label></th>
            <th colSpan="14">
              <input list="PropertyUsageList" name='PropertyUsage' id='PropertyUsage' value={PropertyUsage} onChange={handleChange} />
              <datalist id="PropertyUsageList">
                <option value="Residential">Residential</option>
                <option value="Partly Commercial">Partly Commercial</option>
                <option value="Fully Commercial ">Fully Commercial </option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th colSpan={4}> <label for="nameOfvaluationAgency">Ratio Of Each Type ( Residential / Commercial ):</label></th>
            <th colSpan="14"><input list="Name of valuation Agency" name='nameOfvaluationAgency' id='nameOfvaluationAgency' value={nameOfvaluationAgency} onChange={handleChange} />
              <datalist id="Name of valuation Agency">
                <option value="Residential ">Residential </option>
                <option value="Commercial">Commercial</option>
              </datalist> </th>
          </tr>
          <tr>
            <th colSpan={4}><label for="Type of Structure">Nature of Construction :</label></th>
            <th colSpan="14"><input list="Type of Structure" name='TypeOfStructure' id='TypeOfStructure' value={TypeOfStructure} onChange={handleChange} />
              <datalist id="Type of Structure">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value="Steel Structure with bricks wall And AC Sheet roofing"></option>
              </datalist><br></br></th>
          </tr>


          <tr><th colSpan={4}><label htmlFor='PresentAge'>Age of the Property :</label></th>
            <th colSpan="14"><input type='number' name='PresentAge' id='PresentAge' value={PresentAge} onChange={handleChange}></input></th></tr>

          <tr>
            <th colSpan={4}><label htmlFor='FuturePhysicalLife'>Residual Age :</label></th>
            <th colSpan="14"><input type='number' name='FuturePhysicalLife' id='FuturePhysicalLife' value={FuturePhysicalLife} onChange={handleChange}></input><br></br></th></tr>
           
          <tr>
            <th colSpan={4}><label for='OccupantName'>Occupant  If occupied, Name of the Occupant</label></th>
            <th colSpan="14"><input list="OccupantNameList" name='OccupantName' id='OccupantName' value={formData.OccupantName ?? ''} onChange={handleChange} />
              <datalist id='OccupantNameList'>
                <option value='SELF OCCUPIED'></option>
                <option value='Ranted'></option>
                <option value='Vacant'></option>
                <option value='Under-Construction'></option>
              </datalist></th>
          </tr>

          <tr>
            <th colSpan={4}><label for='subLocality'>If rented, list of occupants & Some part sale out :</label></th>
            <th colSpan="14"><input list="Sub-Locality" name='subLocality' id='subLocality' value={subLocality} onChange={handleChange} />
              <datalist id="Sub-Locality">
                <option value="NO"></option>
                <option value="Yes"></option>
              </datalist><br></br></th>
          </tr>
          </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th colSpan={4}><label htmlFor='PropertyDemarcatedSeparatly'>Plot demarcated at site :</label></th>
            <th colSpan="14">
              <input list="PropertyDemarcatedSeparatlyList" name='PropertyDemarcatedSeparatly' id='PropertyDemarcatedSeparatly' value={PropertyDemarcatedSeparatly} onChange={handleChange} />
              <datalist id="PropertyDemarcatedSeparatlyList">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
              <br></br>
            </th>
          </tr>

          <tr>
            <th colSpan={4}><label htmlFor='PropertyIdentifiedThrough'>Property Identified through * :</label></th>
            <th colSpan="14">
              <input list="PropertyIdentifiedThroughList" name='PropertyIdentifiedThrough' id='PropertyIdentifiedThrough' value={formData.PropertyIdentifiedThrough ?? ''} onChange={handleChange} />
              <datalist id="PropertyIdentifiedThroughList">
                <option value='Yes'>Yes</option>
                <option value='No'>No</option>
              </datalist>
            </th>
          </tr>

          <tr>
            <th colSpan={18}><label> Dimensions Details:</label></th>
          </tr>
          <tr>
            <th colSpan={2}><label>Description</label></th>
            <th colSpan={4}><label>NORTH </label></th>
            <th colSpan={4}><label>EAST </label></th>
            <th colSpan={4}><label>WEST </label></th>
            <th colSpan={4}><label>SOUTH </label></th>
          </tr>
          <tr>
            <th colSpan={2}><label>As Per Document</label></th>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={2}><label>Actual</label></th>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th colSpan={18}><label>Boundaries Details</label></th>
          </tr>

          <tr>
            <th colSpan={2}><label>Description</label></th>
            <th colSpan={4}><label>NORTH </label></th>
            <th colSpan={4}><label>EAST </label></th>
            <th colSpan={4}><label>WEST </label></th>
            <th colSpan={4}><label>SOUTH </label></th>
          </tr>
          <tr>
            <th colSpan={2}><label>As Per Document</label></th>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={2}><label>Actual</label></th>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th colSpan={4}><label for='financierBoardNotice'>Any other features like board of the financier indicating mortgage, notice of court/any authority which may effect the security:</label></th>
            <th colSpan="14"><input list="FinancierBoardNoticeList" name='financierBoardNotice' id='financierBoardNotice' value={formData.financierBoardNotice ?? ''} onChange={handleChange} />
              <datalist id="FinancierBoardNoticeList">
                <option value="Not Available"></option>
                <option value="Available"></option>
              </datalist><br></br></th>
          </tr>


          <tr>
            <th colSpan={4}><label htmlFor="MarketabilityOfProperty">Marketability of the Property ( Excellent/Good/Average/Poor):</label></th>
            <th colSpan="14">
              <input list="MarketabilityList" name='MarketabilityOfProperty' id='MarketabilityOfProperty' value={formData.MarketabilityOfProperty ?? ''} onChange={handleChange} />
              <datalist id="MarketabilityList">
                <option value="Average">Average</option>
                <option value="Poor">Poor</option>
                <option value="Good">Good</option>
                <option value="Excellent">Excellent</option>
              </datalist>
            </th>
          </tr>

          <tr><th colSpan={4}><label for='name'>Stage of Construction :</label></th>
            <th colSpan="5"> <input type='text' name='PercentageCompletion' id='PercentageCompletion' value={PercentageCompletion} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='name'>% of work completed at last visit :</label></th>
            <th colSpan="5"><input type='text' name='RecommendedConstructionValue' id='RecommendedConstructionValue' value={RecommendedConstructionValue} onChange={handleChange}></input><br></br></th></tr>

          <tr>
            <th colSpan={4}><label for='lastVisitDate'>Last Visit Date :</label></th>
            <th colSpan="5"><input type='text' name='lastVisitDate' id='lastVisitDate' value={formData.lastVisitDate ?? ''} onChange={handleChange}></input></th>

            <th colSpan={4}><label for='workCompletedOnDate'>% of work completed at on date:</label></th>
            <th colSpan="5"><input type='text' name='workCompletedOnDate' id='workCompletedOnDate' value={formData.workCompletedOnDate ?? ''} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan={4}><label>Section 4. </label></th>
            <th colSpan={14}><label>Specification & Maintenance </label></th>
          </tr>

          <tr>
            <th colSpan={4}> <label for="Roof Construction">Foundation / Roof /  Flooring :</label></th>
            <th colSpan="14"><input list="Roof Construction" name='RoofConstruction' id='RoofConstruction' value={RoofConstruction} onChange={handleChange} />
              <datalist id="Roof Construction">
                <option value="Stone Found"></option>
                <option value="Rcc Slab "></option>
                <option value="Tin sheet roof "></option>
                <option value="Tiles & CC Flooring "></option>
                <option value="Wooden ceiling roof structure"></option>
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="QualityOfConstruction">Quailty of Construction (Exterior & Interior) :</label></th>
            <th colSpan="14">
              <input list="QualityOfConstructionList" name='QualityOfConstruction' id='QualityOfConstruction' value={formData.QualityOfConstruction ?? ''} onChange={handleChange} />
              <datalist id="QualityOfConstructionList">
                <option value="Average">Average</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Very Good">Very Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist>
            </th>
          </tr>

          <tr>
            <th colSpan={4}><label htmlFor="MaintenanceLevels">Maintenance Levels :</label></th>
            <th colSpan="14">
              <input list="MaintenanceLevelsList" name='MaintenanceLevels' id='MaintenanceLevels' value={formData.MaintenanceLevels ?? ''} onChange={handleChange} />
              <datalist id="MaintenanceLevelsList">
                <option value="Average">Average</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Very Good">Very Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist>
            </th>
          </tr>
          
          <tr>
            <th colSpan={4}><label >Section 5.</label></th>
            <th colSpan={14}><label >Local Authority Compliance & Safety Aspects</label></th>
          </tr>
          
          <tr>
            <th colSpan={9}><label >Setbacks (As per Government by Laws).</label></th>
            <th colSpan={9}><label > Actual Setbacks </label></th>
          </tr>
          <tr>
            <th colSpan={3}><label > FRONT </label></th>
            <th colSpan={2}><label > BACK </label></th>
            <th colSpan={2}><label > SIDE </label></th>
            <th colSpan={2}><label > SIDE </label></th>
            <th colSpan={3}><label > FRONT </label></th>
            <th colSpan={2}><label > BACK </label></th>
            <th colSpan={2}><label > SIDE </label></th>
            <th colSpan={2}><label > SIDE </label></th>
          </tr>
          <tr>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={2} ><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={9}><label for="TypeOfStructure2">Type of Structure :</label></th>
            <th colSpan="9"><input list="TypeOfStructure2List" name='TypeOfStructure2' id='TypeOfStructure2' value={formData.TypeOfStructure2 ?? ''} onChange={handleChange} />
              <datalist id="TypeOfStructure2List">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value="Steel Structure with bricks wall And AC Sheet roofing"></option>
              </datalist><br></br></th></tr>
          <tr>
            <th colSpan={9}><label htmlFor="NoOfFloors">No. Of Floors (Permissible & Actual) :</label></th>
            <th colSpan="9">
              <input list='NoOfFloors' name='NoOfFloors' id='NoOfFloors' value={NoOfFloors} onChange={handleChange} />
              <datalist id="NoOfFloors">
                <option value="Ground + one">Ground + one</option>
                <option value="Ground + two">Ground + two</option>
                <option value="Ground + Three">Ground + Three</option>
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={9}><label for='noOfWings'>No. of Wings :</label></th>
            <th colSpan="9"><input type='text' name='noOfWings' id='noOfWings' value={formData.noOfWings ?? ''} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={9}><label for='noOfFlatOnEachFloor'>No. of Flat on each Floor :</label></th>
            <th colSpan="9"><input type='text' name='noOfFlatOnEachFloor' id='noOfFlatOnEachFloor' value={formData.noOfFlatOnEachFloor ?? ''} onChange={handleChange}></input></th>
          </tr>
            </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th colSpan={9}><label for='internalComposition'>Internal composition of the property :</label></th>
            <th colSpan="9"><input type='text' name='internalComposition' id='internalComposition' value={formData.internalComposition ?? ''} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan={9}><label for='noOfLifts'>No. of lifts in each wings :</label></th>
            <th colSpan="9"><input type='text' name='noOfLifts' id='noOfLifts' value={formData.noOfLifts ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan={9} ><label for='approvedPlanDetails'>Details of approved plan and plans with approval no and date :</label></th>
            <th colSpan="9"><input type='text' name='approvedPlanDetails' id='approvedPlanDetails' value={formData.approvedPlanDetails ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={9}><label for="stateName">Construction permission number and date:</label></th>
            <th colSpan="9"><input list="State" name='stateName' id='stateName' value={stateName} onChange={handleChange} />
              <datalist id="StateName">
                <option value="Available"></option>
                <option value=" Not Available"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th colSpan={9}><label for="violationRisk">Violation observed if any Or is there any risk of demolition in case of violation:</label></th>
            <th colSpan="9"><input list="ViolationRiskList" name='violationRisk' id='violationRisk' value={formData.violationRisk ?? ''} onChange={handleChange} />
              <datalist id="ViolationRiskList">
                <option value="Available"></option>
                <option value=" Not Available"></option>
              </datalist><br></br></th>
          </tr>

          <tr>
            <th colSpan={9}><label for="structureSafety">Structure confirming to safety (load resistance) :</label></th>
            <th colSpan="9"><input list="StructureSafetyList" name='structureSafety' id='structureSafety' value={formData.structureSafety ?? ''} onChange={handleChange} />
              <datalist id="StructureSafetyList">
                <option value="Available"></option>
                <option value=" Not Available"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th colSpan={9}><label htmlFor="Propertyareaiscommunitydominatedare">If plans not available then is the structure confirming to the local practice</label></th>
            <th colSpan="9">
              <input list="PropertyareaiscommunitydominatedareList" name='Propertyareaiscommunitydominatedare' id='Propertyareaiscommunitydominatedare' value={Propertyareaiscommunitydominatedare} onChange={handleChange} />
              <datalist id="PropertyareaiscommunitydominatedareList">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
            </th> </tr>

          <tr>
            <th colSpan={9}><label htmlFor="earthquakeConcern">As per visual inspections & maintenance levels- Does the Structure raise any concern in event of earthquake, cyclones etc.</label></th>
            <th colSpan="9">
              <input list="EarthquakeConcernList" name='earthquakeConcern' id='earthquakeConcern' value={formData.earthquakeConcern ?? ''} onChange={handleChange} />
              <datalist id="EarthquakeConcernList">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
            </th> </tr>

          <tr>
            <th colSpan={4}><label >Section 6.:</label></th>
            <th colSpan={14}><label >Valuation:</label></th>
          </tr>
          <tr>
            <th colSpan={3}><label >Particulars</label></th>
            <th colSpan={4}><label >AREA</label></th>
            <th colSpan={4}><label >RATE</label></th>
            <th colSpan={3}><label >Particulars</label></th>
            <th colSpan={4}><label >VALUE IN RS.</label></th>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Land in SQ.MTR.</label></th>
            <td colSpan={4} ><input type="text" name='Sec6LandArea' placeholder='Area' className={styles.input} value={formData.Sec6LandArea ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='Sec6LandRate' placeholder='Rate' className={styles.input} value={formData.Sec6LandRate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >DLC Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='Sec6LandValue' placeholder='Auto' className={styles.input} value={formData.Sec6LandValue ?? ''} onChange={handleChange} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Const. Of Basement </label></th>
            <td colSpan={4}><input type="text" name='S6_Basement_Area' placeholder='Area' className={styles.input} value={formData.S6_Basement_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S6_Basement_Rate' placeholder='Rate' className={styles.input} value={formData.S6_Basement_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S6_Basement_Value' placeholder='Auto' className={styles.input} value={formData.S6_Basement_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Const. Of G. F. </label></th>
            <td colSpan={4}><input type="text" name='S6_GF_Area' placeholder='Area' className={styles.input} value={formData.S6_GF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S6_GF_Rate' placeholder='Rate' className={styles.input} value={formData.S6_GF_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S6_GF_Value' placeholder='Auto' className={styles.input} value={formData.S6_GF_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Const. Of F.F.</label></th>
            <td colSpan={4}><input type="text" name='S6_FF_Area' placeholder='Area' className={styles.input} value={formData.S6_FF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S6_FF_Rate' placeholder='Rate' className={styles.input} value={formData.S6_FF_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S6_FF_Value' placeholder='Auto' className={styles.input} value={formData.S6_FF_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Const. Of S.F.</label></th>
            <td colSpan={4}><input type="text" name='S6_SF_Area' placeholder='Area' className={styles.input} value={formData.S6_SF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S6_SF_Rate' placeholder='Rate' className={styles.input} value={formData.S6_SF_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S6_SF_Value' placeholder='Auto' className={styles.input} value={formData.S6_SF_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>


          <tr>
            <th colSpan={3}><label >Cost of Const. Of T.F.</label></th>
            <td colSpan={4}><input type="text" name='S6_TF_Area' placeholder='Area' className={styles.input} value={formData.S6_TF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S6_TF_Rate' placeholder='Rate' className={styles.input} value={formData.S6_TF_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S6_TF_Value' placeholder='Auto' className={styles.input} value={formData.S6_TF_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>


          <tr>
            <th colSpan={3}><label >Cost of Const. Of 4th Floor.</label></th>
            <td colSpan={4}><input type="text" name='S6_4F_Area' placeholder='Area' className={styles.input} value={formData.S6_4F_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S6_4F_Rate' placeholder='Rate' className={styles.input} value={formData.S6_4F_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S6_4F_Value' placeholder='Auto' className={styles.input} value={formData.S6_4F_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>


          <tr>
            <th colSpan={4}><label >Total Cost of Property.</label></th>
            <td colSpan={14}><input type="text" name='S6_TotalCost' placeholder='Auto' className={styles.input} value={formData.S6_TotalCost ?? ''} readOnly style={{backgroundColor:'#fffbe6', fontWeight:'bold', color:'#b45309'}} /></td>
          </tr>

          <tr>
            <th colSpan={18}><label >MARKET VALUE</label></th>
          </tr>

          <tr>
            <th colSpan={3}><label >Particulars</label></th>
            <th colSpan={4}><label >AREA</label></th>
            <th colSpan={4}><label >RATE</label></th>
            <th colSpan={3}><label >Particulars</label></th>
            <th colSpan={4}><label >VALUE IN RS.</label></th>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Land in SQ.FT.</label></th>
            <td colSpan={4} ><input type="text" name='Sec7LandArea' placeholder='Area' className={styles.input} value={formData.Sec7LandArea ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='Sec7LandRate' placeholder='Rate' className={styles.input} value={formData.Sec7LandRate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Rate</label></th>
            <td colSpan={4}><input type="text" name='Sec7LandValue' placeholder='Auto' className={styles.input} value={formData.Sec7LandValue ?? ''} onChange={handleChange} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Const. Of Basement </label></th>
            <td colSpan={4}><input type="text" name='S7_Basement_Area' placeholder='Area' className={styles.input} value={formData.S7_Basement_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S7_Basement_Rate' placeholder='Rate' className={styles.input} value={formData.S7_Basement_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S7_Basement_Value' placeholder='Auto' className={styles.input} value={formData.S7_Basement_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Const. Of G.F.</label></th>
            <td colSpan={4}><input type="text" name='S7_GF_Area' placeholder='Area' className={styles.input} value={formData.S7_GF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S7_GF_Rate' placeholder='Rate' className={styles.input} value={formData.S7_GF_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S7_GF_Value' placeholder='Auto' className={styles.input} value={formData.S7_GF_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Const. Of F.F.</label></th>
            <td colSpan={4}><input type="text" name='S7_FF_Area' placeholder='Area' className={styles.input} value={formData.S7_FF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S7_FF_Rate' placeholder='Rate' className={styles.input} value={formData.S7_FF_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S7_FF_Value' placeholder='Auto' className={styles.input} value={formData.S7_FF_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Const. Of S.F.</label></th>
            <td colSpan={4}><input type="text" name='S7_SF_Area' placeholder='Area' className={styles.input} value={formData.S7_SF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S7_SF_Rate' placeholder='Rate' className={styles.input} value={formData.S7_SF_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S7_SF_Value' placeholder='Auto' className={styles.input} value={formData.S7_SF_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Const. Of T.F</label></th>
            <td colSpan={4}><input type="text" name='S7_TF_Area' placeholder='Area' className={styles.input} value={formData.S7_TF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S7_TF_Rate' placeholder='Rate' className={styles.input} value={formData.S7_TF_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S7_TF_Value' placeholder='Auto' className={styles.input} value={formData.S7_TF_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label >Cost of Const. Of 4th Floor</label></th>
            <td colSpan={4}><input type="text" name='S7_4F_Area' placeholder='Area' className={styles.input} value={formData.S7_4F_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='S7_4F_Rate' placeholder='Rate' className={styles.input} value={formData.S7_4F_Rate ?? ''} onChange={handleChange} /></td>
            <th colSpan={3}><label >Market Value in Rs.</label></th>
            <td colSpan={4}><input type="text" name='S7_4F_Value' placeholder='Auto' className={styles.input} value={formData.S7_4F_Value ?? ''} readOnly style={{backgroundColor:'#f0fff0', fontWeight:'bold'}} /></td>
          </tr>
         </table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
          <th colSpan={4}><label for='name'>Total Cost of Property:</label></th>
          <th colSpan="14"><input type='text' name='S7_TotalCost' id='S7_TotalCost' value={formData.S7_TotalCost ?? ''} readOnly style={{backgroundColor:'#fffbe6', fontWeight:'bold', color:'#b45309'}} /><br></br></th>
          </tr> 

          <tr>
              <th colSpan={4}><label for='name'>Conservative Value ( Sale within 80 %) :</label></th>
              <th colSpan="14"><input type='text' name='Conservative80' id='Conservative80' value={formData.Conservative80 ?? ''} readOnly style={{backgroundColor:'#f0f4ff', fontWeight:'bold', color:'#1d4ed8'}} /></th>
            </tr>
            <tr>
              <th colSpan={4}><label for='name'>Conservative Value ( Sale within 70 %) :</label></th>
              <th colSpan="14"><input type='text' name='Conservative70' id='Conservative70' value={formData.Conservative70 ?? ''} readOnly style={{backgroundColor:'#f0f4ff', fontWeight:'bold', color:'#1d4ed8'}} /></th>
            </tr>


            <tr>
              <th rowSpan={3} colSpan={2}><label>  PRICE CONFIRM FROM :</label></th>
              
             <th colSpan={4}><label for='localDealerName'>Local Property Dealer/ Local Person Name :</label></th>
            <th colSpan="4"><input type='text' name='localDealerName' id='localDealerName' value={formData.localDealerName ?? ''} onChange={handleChange}></input></th>

            <th colSpan={4} ><label for='localPersonName'>Name of Local Person / Property Dealer:</label></th>
            <th colSpan="4"><input type='text' name='localPersonName' id='localPersonName' value={formData.localPersonName ?? ''} onChange={handleChange}></input></th>
            </tr>
            <tr>
              <th colSpan={4}><label for='localDealerNo'>Local Dealer No./ Local Dealer Shop Name :</label></th>
            <th colSpan="4"><input type='text' name='localDealerNo' id='localDealerNo' value={formData.localDealerNo ?? ''} onChange={handleChange}></input><br></br></th>

            <th colSpan={4}><label for='shopName'>Number / Shop Name  :</label></th>
            <th colSpan="4"><input type='text' name='shopName' id='shopName' value={formData.shopName ?? ''} onChange={handleChange}></input><br></br></th>
            </tr>

            <tr>
              <th colSpan={4}><label for='valuRateByDealer'>Value Rate According To Dealer :</label></th>
            <th colSpan="4"><input type='text' name='valuRateByDealer' id='valuRateByDealer' value={formData.valuRateByDealer ?? ''} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='rateAsPerMarket'>ACCORDING TO MARKET SITUATION  :</label></th>
            <th colSpan="4"><input type='text' name='rateAsPerMarket' id='rateAsPerMarket' value={formData.rateAsPerMarket ?? ''} onChange={handleChange}></input></th>
            </tr>

           
            <tr>
              <th colSpan={4}><label >Section 7.</label></th>
              <th colSpan={14}><label >REMARKS</label></th>
            </tr>
            
             <tr>
            <th colSpan="18"><name>Remarks/Observation :</name></th></tr>
          {[1, 2, 3, 4, 5].map(n => (
            <tr key={n}>
              <th colSpan={2}><label htmlFor={`Remark${n}`}>Remark {n} :</label></th>
              <th colSpan={16}>
                <input type="text" id={`Remark${n}`} name={`remark${n}`} list={`Remark${n}List`} value={formData[`remark${n}`] || ''} onChange={handleChange} />
                <datalist id={`Remark${n}List`}>
                  <option value="" />
                  <option value="Address - " />
                  <option value="Area " />
                  <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II,Commencement Certificate, Approvedn Drawing plan" />
                  <option value="Unit number,Name plate and society board is not displayed on site.Property is identified  through Person met at the site" />
                </datalist>
                <br />
              </th>
            </tr>
          ))}
               
          <tr>
            <th colSpan={3}><label htmlFor='nameOfConsumer'>Name of Consumer:</label></th>
            <th colSpan="3"><input type='text' name='nameOfConsumer' id='nameOfConsumer' value={formData.nameOfConsumer ?? ''} onChange={handleChange}></input><br></br></th>

             <th colSpan={3}><label htmlFor='electMeterNumber'>Elect. Meter Number </label></th>
            <th colSpan="3"><input type='text' name='electMeterNumber' id='electMeterNumber' value={formData.electMeterNumber ?? ''} onChange={handleChange}></input><br></br></th>

             <th colSpan={3}><label htmlFor='electBillNumber'>Elect. Bill Number:</label></th>
            <th colSpan="3"><input type='text' name='electBillNumber' id='electBillNumber' value={formData.electBillNumber ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan={4}><label for='personMetAtSiteName'>Name of the person met at a site :</label></th>
            <th colSpan="5"><input type='text' name='personMetAtSiteName' id='personMetAtSiteName' value={personMetAtSiteName} onChange={handleChange}></input><br></br></th>
           
           <th colSpan={4}><label for='relationWithApplicant'>Relation with Applicant  :</label></th>
          <th colSpan="5"><input type='text' name='relationWithApplicant' id='relationWithApplicant' value={formData.relationWithApplicant ?? ''} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4}><label >PUPOSED CONSTRUCTION / RENOVATION</label></th>
            <th colSpan={5}><label >Area ( To Be Constructed )</label></th>
            <th colSpan={4}><label >Unit Rate ( In Sq.FT.)</label></th>
            <th colSpan={5}><label >Total Estimated Value </label></th>
          </tr>
          <tr>
            <th colSpan={4}><label >ESTIMATE VALUE </label></th>
             <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
              <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
               <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
          </tr> 
           <tr><td colSpan={2}> <name>Declartion :</name></td>
            <td colSpan="16"><p>
              (1) The property was inspected by our Engineer <td ><input type="text" placeholder='' className={styles.input} style={{ fontSize: '20px' }} /></td><br></br>
              (2) We have no direct or indirect interest in the property valued.<br></br>
              (3) The information furnished above is true and correct to the best of our knowledge and belief and takes into account information and / or documents submitted or shown to us by the client.<br></br>
              (4) The fair market value indicated in the report is an opinion of the value prevailing on the date of the said report and is based on market feedback on values of similar properties. The client is free to obtain other independent opinions on the same.<br></br>
              (5)The fair market value of such properties / localities may increase or decrease, depending on the future market conditions and scenarios.<br></br>
              (6) This report does not certify or confirm any ownership or title of the property that has been valued.<br></br>
            </p><br></br></td></tr>

        

          
          
          <tr><th colSpan={4}><label for='name'>Latitude :</label></th>
            <th colSpan="5"><input type='text' name='Latitude' id='Latitude' value={Latitude} onChange={handleChange}></input></th>

            <th colSpan={4}><label for='name'>Longitude :</label></th>
            <th colSpan="5"><input type='text' name='Longitude' id='Longitude' value={Longitude} onChange={handleChange}></input><br></br></th></tr> </table>
            <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr><td colSpan="18"><name>PROPERTTY DOCUMENTS </name></td></tr>

          <tr>
            <td colSpan="9">
              <name>{formData.UploadphotoHall_label || 'Upload photo Document'}:</name>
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
                  <label htmlFor='UploadphotoHall'>Upload photo Document:</label>
                  <input type='file' name='UploadphotoHall' id='UploadphotoHall' onChange={handleFileChange} />
                </>
              )}
            </td>
            <td colSpan="9">
              <name>{formData.UploadphotoKichen_label || 'Upload photo Document:'}</name>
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
                  <label htmlFor='UploadphotoKichen'>Upload photo Document:</label>
                  <input type='file' name='UploadphotoKichen' id='UploadphotoKichen' onChange={handleFileChange} />
                </>
              )}
            </td>
          </tr>

          <tr>
            <td colSpan="9">
              <name>{formData.UploadphotoBedroom_label || 'Upload photo Document'}:</name>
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
                  <label htmlFor='UploadphotoBedroom'>Upload photo Document:</label>
                  <input type='file' name='UploadphotoBedroom' id='UploadphotoBedroom' onChange={handleFileChange} />
                </>
              )}
            </td>
            <td colSpan="9">
              <name>{formData.UploadphotoOtherRoom_label || 'Upload photo Document:'}</name>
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
                  <label htmlFor='UploadphotoOtherRoom'>Upload photo Document:</label>
                  <input type='file' name='UploadphotoOtherRoom' id='UploadphotoOtherRoom' onChange={handleFileChange} />
                </>
              )}
            </td>
          </tr> </table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
            
          <tr>

            <td colSpan="18">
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
          </tr></table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

       

          <tr><td colSpan="18"><name>PHOTOGRAPHS OF PROPERTY:</name></td></tr>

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
